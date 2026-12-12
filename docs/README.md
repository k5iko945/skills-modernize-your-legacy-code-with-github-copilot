# Student Account Management Program

This directory contains documentation for the COBOL account-management example in `src/cobol`. The program provides a menu to view an account balance, credit the account, or debit it.

## COBOL files

### `main.cob` — `MainProgram`

Displays the menu and routes the user's selection to the `Operations` program:

- **1 — View Balance:** calls `Operations` with `TOTAL`.
- **2 — Credit Account:** calls `Operations` with `CREDIT`.
- **3 — Debit Account:** calls `Operations` with `DEBIT`.
- **4 — Exit:** ends the menu loop and the program.

Other selections display an invalid-choice message and return to the menu.

### `operations.cob` — `Operations`

Implements the account actions and interacts with `DataProgram`:

- **View:** reads the stored balance and displays it.
- **Credit:** accepts an amount, reads the balance, adds the amount, writes the updated balance, and displays it.
- **Debit:** accepts an amount, reads the balance, and checks whether the balance covers the debit. If it does, the program subtracts and saves the amount; otherwise, it displays an insufficient-funds message and leaves the balance unchanged.

### `data.cob` — `DataProgram`

Holds the account balance and provides the storage interface used by `Operations`. Its balance starts at **1000.00**. A `READ` operation copies that balance to the caller; a `WRITE` operation copies the caller's balance back into storage.

The balance is held in COBOL working storage, not written to a file or database, so this example does not provide durable account storage.

## Account rules and current limitations

- The account starts with a balance of **1000.00**.
- A debit is allowed only when the current balance is greater than or equal to the requested amount; an insufficient-funds debit does not update the balance.
- Credits are added directly to the balance.
- The program does not explicitly reject zero or negative amounts, validate the entered amount, or impose a separate transaction limit. It relies on the COBOL numeric fields (`PIC 9(6)V99`) for the amount and balance.
- Changes remain only in the program's working storage and are not persisted across program runs.

## Node.js accounting application

The modernized application is in `src/accounting`. It preserves the four menu options and the in-memory balance lifecycle. Amounts use integer cents, and credits that would exceed the COBOL balance field's maximum of **999999.99** are rejected to protect data integrity. Zero-value transactions remain allowed; invalid or negative input is rejected.

Run the application and its tests from `src/accounting`:

```sh
npm install
npm start
npm test
```

The application uses only Node.js built-in modules, so there are no third-party runtime dependencies. To debug it in VS Code, select **Run Accounting Application** in the Run and Debug view.

## Sequence diagram

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    loop Until the user exits
        Main->>User: Display menu
        Main->>User: Prompt for choice
        User->>Main: Enter choice

        alt View balance (choice 1)
            Main->>Ops: TOTAL
            Ops->>Data: READ
            Data-->>Ops: Current balance
            Ops-->>User: Display current balance
        else Credit account (choice 2)
            Main->>Ops: CREDIT
            Ops->>User: Prompt for credit amount
            User->>Ops: Enter amount
            Ops->>Data: READ
            Data-->>Ops: Current balance
            Ops->>Ops: Add amount to balance
            Ops->>Data: WRITE updated balance
            Ops-->>User: Display credited amount and new balance
        else Debit account (choice 3)
            Main->>Ops: DEBIT
            Ops->>User: Prompt for debit amount
            User->>Ops: Enter amount
            Ops->>Data: READ
            Data-->>Ops: Current balance
            alt Balance covers debit
                Ops->>Ops: Subtract amount from balance
                Ops->>Data: WRITE updated balance
                Ops-->>User: Display debited amount and new balance
            else Insufficient funds
                Ops-->>User: Display insufficient-funds message
            end
        else Exit (choice 4)
            Main->>Main: End menu loop
        else Invalid choice
            Main-->>User: Display invalid-choice message
        end
    end
    Main-->>User: Display goodbye message
```