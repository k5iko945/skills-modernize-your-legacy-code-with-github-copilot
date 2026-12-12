const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const test = require("node:test");

const appPath = path.join(__dirname, "index.js");

function runApp(input) {
  const result = spawnSync(process.execPath, [appPath], {
    encoding: "utf8",
    input,
  });

  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function menuCount(output) {
  return (output.match(/Account Management System/g) ?? []).length;
}

test("ACC-001 displays all menu options and the initial balance", () => {
  const output = runApp("1\n4\n");

  assert.match(output, /1\. View Balance\n2\. Credit Account\n3\. Debit Account\n4\. Exit/);
  assert.match(output, /Current balance: 001000\.00/);
});

test("ACC-002 reports an invalid menu choice and displays the menu again", () => {
  const output = runApp("9\n1\n4\n");

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.equal(menuCount(output), 3);
  assert.match(output, /Current balance: 001000\.00/);
});

test("ACC-003 credits a positive amount with cents and retains the new balance", () => {
  const output = runApp("2\n250.50\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001250\.50/);
  assert.match(output, /Current balance: 001250\.50/);
});

test("ACC-004 accepts a zero-value credit without changing the balance", () => {
  const output = runApp("2\n0.00\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test("ACC-005 debits an amount less than the balance", () => {
  const output = runApp("3\n125.25\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 000874\.75/);
  assert.match(output, /Current balance: 000874\.75/);
});

test("ACC-006 permits a debit equal to the available balance", () => {
  const output = runApp("3\n1000.00\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assert.match(output, /Current balance: 000000\.00/);
});

test("ACC-007 rejects a debit greater than the balance without changing it", () => {
  const output = runApp("3\n1000.01\n1\n4\n");

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test("ACC-008 accepts a zero-value debit without changing the balance", () => {
  const output = runApp("3\n0.00\n1\n4\n");

  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assert.match(output, /Current balance: 001000\.00/);
});

test("ACC-009 retains updates across multiple operations in one run", () => {
  const output = runApp("2\n50.00\n3\n20.00\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 001050\.00/);
  assert.match(output, /Amount debited\. New balance: 001030\.00/);
  assert.match(output, /Current balance: 001030\.00/);
  assert.equal(menuCount(output), 4);
});

test("ACC-010 exits with a goodbye message and does not redisplay the menu", () => {
  const output = runApp("4\n");

  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal(menuCount(output), 1);
});

test("ACC-011 handles the near-maximum credit precisely in cents", () => {
  const output = runApp("2\n998999.99\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 999999\.99/);
  assert.match(output, /Current balance: 999999\.99/);
});

test("ACC-012 reaches the maximum representable balance through staged credits", () => {
  const output = runApp("2\n998999.90\n2\n0.09\n1\n4\n");

  assert.match(output, /Amount credited\. New balance: 999999\.90/);
  assert.match(output, /Amount credited\. New balance: 999999\.99/);
  assert.match(output, /Current balance: 999999\.99/);
});

test("ACC-013 rejects a credit that would exceed the balance field capacity", () => {
  const output = runApp("2\n999000.00\n1\n4\n");

  assert.match(output, /Credit would exceed the maximum balance of 999999\.99\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test("ACC-014 rejects a negative transaction amount and keeps running", () => {
  const output = runApp("2\n-1.00\n1\n4\n");

  assert.match(output, /Invalid amount\. Enter a value from 0\.00 to 999999\.99\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.equal(menuCount(output), 3);
});

test("ACC-015 rejects a nonnumeric transaction amount and keeps running", () => {
  const output = runApp("3\nabc\n1\n4\n");

  assert.match(output, /Invalid amount\. Enter a value from 0\.00 to 999999\.99\./);
  assert.match(output, /Current balance: 001000\.00/);
  assert.equal(menuCount(output), 3);
});

test("ACC-016 initializes a new process with the original balance", () => {
  const firstProcess = runApp("2\n50.00\n4\n");
  const secondProcess = runApp("1\n4\n");

  assert.match(firstProcess, /Amount credited\. New balance: 001050\.00/);
  assert.match(secondProcess, /Current balance: 001000\.00/);
});
