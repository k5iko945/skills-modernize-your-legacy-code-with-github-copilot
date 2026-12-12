const readline = require("node:readline");

const INITIAL_BALANCE_CENTS = 100000;
const MAX_BALANCE_CENTS = 99999999;

class Account {
  constructor(balanceCents = INITIAL_BALANCE_CENTS) {
    if (!Number.isSafeInteger(balanceCents) || balanceCents < 0 || balanceCents > MAX_BALANCE_CENTS) {
      throw new RangeError("Balance must be between 0.00 and 999999.99.");
    }

    this.balanceCents = balanceCents;
  }

  getBalance() {
    return this.balanceCents;
  }

  credit(amountCents) {
    if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
      throw new RangeError("Credit amount must be a non-negative number of cents.");
    }
    if (this.balanceCents + amountCents > MAX_BALANCE_CENTS) {
      throw new RangeError("Credit would exceed the maximum balance of 999999.99.");
    }

    this.balanceCents += amountCents;
  }

  debit(amountCents) {
    if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
      throw new RangeError("Debit amount must be a non-negative number of cents.");
    }
    if (this.balanceCents < amountCents) {
      return false;
    }

    this.balanceCents -= amountCents;
    return true;
  }
}

function parseAmount(input) {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) {
    return null;
  }

  const dollars = Number(match[1]);
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  return dollars * 100 + cents;
}

function formatBalance(balanceCents) {
  const dollars = Math.floor(balanceCents / 100);
  const cents = balanceCents % 100;
  return `${String(dollars).padStart(6, "0")}.${String(cents).padStart(2, "0")}`;
}

async function runAccounting(input = process.stdin, output = process.stdout) {
  const account = new Account();
  const prompt = readline.createInterface({ input, output, terminal: Boolean(input.isTTY) });
  const lines = prompt[Symbol.asyncIterator]();

  async function ask(message) {
    output.write(`${message}\n`);
    const result = await lines.next();
    return result.done ? null : result.value.trim();
  }

  try {
    let running = true;
    while (running) {
      output.write("--------------------------------\n");
      output.write("Account Management System\n");
      output.write("1. View Balance\n");
      output.write("2. Credit Account\n");
      output.write("3. Debit Account\n");
      output.write("4. Exit\n");
      output.write("--------------------------------\n");

      const choice = await ask("Enter your choice (1-4): ");
      if (choice === null || choice === "4") {
        running = false;
      } else if (choice === "1") {
        output.write(`Current balance: ${formatBalance(account.getBalance())}\n`);
      } else if (choice === "2" || choice === "3") {
        const isCredit = choice === "2";
        const amountInput = await ask(`Enter ${isCredit ? "credit" : "debit"} amount: `);
        if (amountInput === null) {
          running = false;
          continue;
        }

        const amountCents = parseAmount(amountInput);
        if (amountCents === null || amountCents > MAX_BALANCE_CENTS) {
          output.write("Invalid amount. Enter a value from 0.00 to 999999.99.\n");
        } else if (isCredit) {
          try {
            account.credit(amountCents);
            output.write(`Amount credited. New balance: ${formatBalance(account.getBalance())}\n`);
          } catch (error) {
            if (!(error instanceof RangeError)) {
              throw error;
            }
            output.write("Credit would exceed the maximum balance of 999999.99.\n");
          }
        } else if (account.debit(amountCents)) {
          output.write(`Amount debited. New balance: ${formatBalance(account.getBalance())}\n`);
        } else {
          output.write("Insufficient funds for this debit.\n");
        }
      } else {
        output.write("Invalid choice, please select 1-4.\n");
      }
    }

    output.write("Exiting the program. Goodbye!\n");
  } finally {
    prompt.close();
  }
}

if (require.main === module) {
  runAccounting().catch((error) => {
    console.error("Accounting application failed:", error);
    process.exitCode = 1;
  });
}

module.exports = { Account, formatBalance, parseAmount, runAccounting };
