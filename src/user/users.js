export const users = [
  {
    id: 1,
    name: 'John Doe',
    email: 'john.doe@example.com',
    balance: 1500.75,
    status: 'Active',
    joined: '2023-01-15',
    lastLogin: '2025-10-18',
    transactions: [
      { id: 1, date: '2025-10-15', amount: 100, type: 'Deposit' },
      { id: 2, date: '2025-10-16', amount: -50, type: 'Withdrawal' },
    ],
  },
  {
    id: 2,
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    balance: 2500.00,
    status: 'Active',
    joined: '2023-02-20',
    lastLogin: '2025-10-19',
    transactions: [
      { id: 1, date: '2025-10-17', amount: 500, type: 'Deposit' },
    ],
  },
  {
    id: 3,
    name: 'Peter Jones',
    email: 'peter.jones@example.com',
    balance: 500.50,
    status: 'Inactive',
    joined: '2023-03-10',
    lastLogin: '2025-09-01',
    transactions: [],
  },
];