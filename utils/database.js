import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("moneytracker.db");

// Initialize database
export const initDatabase = () => {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);

  // Create savings settings table
  db.execSync(`
    CREATE TABLE IF NOT EXISTS savings_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      percentage REAL NOT NULL DEFAULT 0,
      UNIQUE(year, month)
    );
  `);

  // Create budget limits table
  db.execSync(`
    CREATE TABLE IF NOT EXISTS budget_limits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      limit_amount REAL NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      UNIQUE(category, year, month)
    );
  `);

  // Create financial goals table
  db.execSync(`
    CREATE TABLE IF NOT EXISTS financial_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      icon TEXT DEFAULT 'flag',
      color TEXT DEFAULT '#3B82F6',
      deadline TEXT,
      is_completed INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Create descriptions table
  db.execSync(`
    CREATE TABLE IF NOT EXISTS saved_descriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL UNIQUE,
      usage_count INTEGER NOT NULL DEFAULT 1,
      last_used TEXT DEFAULT CURRENT_TIMESTAMP,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Backward-compatible migration for users with an older saved_descriptions schema.
  // CREATE TABLE IF NOT EXISTS will not add new columns to an existing table.
  const descriptionColumns = db.getAllSync(
    "PRAGMA table_info(saved_descriptions)",
  );
  const descriptionColumnNames = new Set(
    descriptionColumns.map((column) => column.name),
  );

  if (!descriptionColumnNames.has("usage_count")) {
    db.execSync(
      "ALTER TABLE saved_descriptions ADD COLUMN usage_count INTEGER NOT NULL DEFAULT 1",
    );
  }

  if (!descriptionColumnNames.has("last_used")) {
    db.execSync(
      "ALTER TABLE saved_descriptions ADD COLUMN last_used TEXT DEFAULT CURRENT_TIMESTAMP",
    );
  }

  if (!descriptionColumnNames.has("created_at")) {
    db.execSync(
      "ALTER TABLE saved_descriptions ADD COLUMN created_at TEXT DEFAULT CURRENT_TIMESTAMP",
    );
  }
};

// Get savings percentage for a specific month
export const getSavingsPercentage = async (year, month) => {
  const result = db.getFirstSync(
    "SELECT percentage FROM savings_settings WHERE year = ? AND month = ?",
    [year, month],
  );
  return result?.percentage || 0;
};

// Set savings percentage for a specific month
export const setSavingsPercentage = async (year, month, percentage) => {
  db.runSync(
    `INSERT INTO savings_settings (year, month, percentage) 
     VALUES (?, ?, ?) 
     ON CONFLICT(year, month) DO UPDATE SET percentage = ?`,
    [year, month, percentage, percentage],
  );
};

// Get savings summary for a month
export const getSavingsSummary = async (year, month) => {
  const percentage = await getSavingsPercentage(year, month);
  const summary = await getMonthSummary(year, month);

  const targetSavings = (summary.income * percentage) / 100;
  const actualSavings = summary.balance; // What user actually saved (income - expenses)
  const savingsProgress =
    targetSavings > 0
      ? Math.min((actualSavings / targetSavings) * 100, 100)
      : 0;

  return {
    percentage,
    targetSavings,
    actualSavings,
    savingsProgress,
    income: summary.income,
    expense: summary.expense,
    isOnTrack: actualSavings >= targetSavings,
  };
};

// Add a new transaction
export const addTransaction = async (transaction) => {
  const { type, amount, description, category, date } = transaction;
  const result = db.runSync(
    "INSERT INTO transactions (type, amount, description, category, date) VALUES (?, ?, ?, ?, ?)",
    [type, amount, description || "", category, date],
  );
  return result;
};

// Get transactions by month
export const getTransactionsByMonth = async (year, month) => {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate =
    month === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(month + 1).padStart(2, "0")}-01`;

  const transactions = db.getAllSync(
    "SELECT * FROM transactions WHERE date >= ? AND date < ? ORDER BY date DESC",
    [startDate, endDate],
  );
  return transactions;
};

// Get month summary
export const getMonthSummary = async (year, month) => {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate =
    month === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(month + 1).padStart(2, "0")}-01`;

  const result = db.getFirstSync(
    `SELECT 
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
    FROM transactions 
    WHERE date >= ? AND date < ?`,
    [startDate, endDate],
  );

  const income = result?.income || 0;
  const expense = result?.expense || 0;
  const balance = income - expense;

  return { income, expense, balance };
};

// Get expense breakdown by category
export const getExpenseBreakdown = async (year, month) => {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate =
    month === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(month + 1).padStart(2, "0")}-01`;

  const breakdown = db.getAllSync(
    `SELECT category, SUM(amount) as total 
    FROM transactions 
    WHERE type = 'expense' AND date >= ? AND date < ?
    GROUP BY category 
    ORDER BY total DESC`,
    [startDate, endDate],
  );
  return breakdown;
};

// Get income breakdown by category
export const getIncomeBreakdown = async (year, month) => {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate =
    month === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(month + 1).padStart(2, "0")}-01`;

  const breakdown = db.getAllSync(
    `SELECT category, SUM(amount) as total 
    FROM transactions 
    WHERE type = 'income' AND date >= ? AND date < ?
    GROUP BY category 
    ORDER BY total DESC`,
    [startDate, endDate],
  );
  return breakdown;
};

// Update a transaction
export const updateTransaction = async (id, transaction) => {
  const { type, amount, description, category, date } = transaction;
  const result = db.runSync(
    "UPDATE transactions SET type = ?, amount = ?, description = ?, category = ?, date = ? WHERE id = ?",
    [type, amount, description || "", category, date, id],
  );
  return result;
};

// Delete a transaction
export const deleteTransaction = async (id) => {
  const result = db.runSync("DELETE FROM transactions WHERE id = ?", [id]);
  return result;
};

// ==================== BUDGET LIMITS ====================

// Set budget limit for a category
export const setBudgetLimit = async (category, limitAmount, year, month) => {
  db.runSync(
    `INSERT INTO budget_limits (category, limit_amount, year, month) 
     VALUES (?, ?, ?, ?) 
     ON CONFLICT(category, year, month) DO UPDATE SET limit_amount = ?`,
    [category, limitAmount, year, month, limitAmount],
  );
};

// Get budget limit for a category
export const getBudgetLimit = async (category, year, month) => {
  const result = db.getFirstSync(
    "SELECT * FROM budget_limits WHERE category = ? AND year = ? AND month = ?",
    [category, year, month],
  );
  return result;
};

// Get all budget limits for a month with spent amounts
export const getAllBudgetLimits = async (year, month) => {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate =
    month === 12
      ? `${year + 1}-01-01`
      : `${year}-${String(month + 1).padStart(2, "0")}-01`;

  const limits = db.getAllSync(
    "SELECT * FROM budget_limits WHERE year = ? AND month = ?",
    [year, month],
  );

  // Get spent amount for each category
  const result = await Promise.all(
    limits.map(async (limit) => {
      const spentResult = db.getFirstSync(
        `SELECT COALESCE(SUM(amount), 0) as spent 
       FROM transactions 
       WHERE category = ? AND type = 'expense' AND date >= ? AND date < ?`,
        [limit.category, startDate, endDate],
      );
      return {
        ...limit,
        spent: spentResult?.spent || 0,
        remaining: limit.limit_amount - (spentResult?.spent || 0),
        percentage: ((spentResult?.spent || 0) / limit.limit_amount) * 100,
      };
    }),
  );

  return result;
};

// Delete budget limit
export const deleteBudgetLimit = async (id) => {
  db.runSync("DELETE FROM budget_limits WHERE id = ?", [id]);
};

// ==================== SEARCH & FILTER ====================

// Search transactions with filters
export const searchTransactions = async (filters = {}) => {
  let query = "SELECT * FROM transactions WHERE 1=1";
  const params = [];

  if (filters.searchQuery) {
    query += " AND (description LIKE ? OR category LIKE ?)";
    params.push(`%${filters.searchQuery}%`, `%${filters.searchQuery}%`);
  }

  if (filters.type) {
    query += " AND type = ?";
    params.push(filters.type);
  }

  if (filters.category) {
    query += " AND category = ?";
    params.push(filters.category);
  }

  if (filters.startDate) {
    query += " AND date >= ?";
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    query += " AND date <= ?";
    params.push(filters.endDate);
  }

  if (filters.minAmount !== undefined && filters.minAmount !== "") {
    query += " AND amount >= ?";
    params.push(parseFloat(filters.minAmount));
  }

  if (filters.maxAmount !== undefined && filters.maxAmount !== "") {
    query += " AND amount <= ?";
    params.push(parseFloat(filters.maxAmount));
  }

  query += " ORDER BY date DESC";

  if (filters.limit) {
    query += " LIMIT ?";
    params.push(filters.limit);
  }

  const transactions = db.getAllSync(query, params);
  return transactions;
};

// ==================== FINANCIAL GOALS ====================

// Add a new financial goal
export const addFinancialGoal = async (goal) => {
  const { name, target_amount, icon, color, deadline } = goal;
  db.runSync(
    "INSERT INTO financial_goals (name, target_amount, icon, color, deadline) VALUES (?, ?, ?, ?, ?)",
    [name, target_amount, icon || "flag", color || "#3B82F6", deadline || null],
  );
};

// Get all financial goals
export const getAllFinancialGoals = async () => {
  const goals = db.getAllSync(
    "SELECT * FROM financial_goals ORDER BY is_completed, created_at DESC",
  );
  return goals;
};

// Update goal progress (add money to goal)
export const updateGoalProgress = async (id, amount) => {
  const goal = db.getFirstSync("SELECT * FROM financial_goals WHERE id = ?", [
    id,
  ]);
  if (goal) {
    const newAmount = goal.current_amount + amount;
    const isCompleted = newAmount >= goal.target_amount ? 1 : 0;
    db.runSync(
      "UPDATE financial_goals SET current_amount = ?, is_completed = ? WHERE id = ?",
      [newAmount, isCompleted, id],
    );
  }
};

// Delete a financial goal
export const deleteFinancialGoal = async (id) => {
  db.runSync("DELETE FROM financial_goals WHERE id = ?", [id]);
};

// Update financial goal
export const updateFinancialGoal = async (id, goal) => {
  const { name, target_amount, current_amount, icon, color, deadline } = goal;
  const isCompleted = current_amount >= target_amount ? 1 : 0;
  db.runSync(
    "UPDATE financial_goals SET name = ?, target_amount = ?, current_amount = ?, icon = ?, color = ?, deadline = ?, is_completed = ? WHERE id = ?",
    [
      name,
      target_amount,
      current_amount,
      icon,
      color,
      deadline,
      isCompleted,
      id,
    ],
  );
};

// ==================== CATEGORY TRENDS ====================

// Get category spending for multiple months (for trends)
export const getCategoryTrends = async (category, months = 6) => {
  const trends = [];
  const currentDate = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - i,
      1,
    );
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
    const endDate =
      month === 12
        ? `${year + 1}-01-01`
        : `${year}-${String(month + 1).padStart(2, "0")}-01`;

    const result = db.getFirstSync(
      `SELECT COALESCE(SUM(amount), 0) as total 
       FROM transactions 
       WHERE category = ? AND type = 'expense' AND date >= ? AND date < ?`,
      [category, startDate, endDate],
    );

    trends.push({
      month: date.toLocaleString("default", { month: "short" }),
      year: year,
      total: result?.total || 0,
    });
  }

  return trends;
};

// Get all categories spending trends
export const getAllCategoryTrends = async (months = 6) => {
  const categories = [
    "Food",
    "Transport",
    "Shopping",
    "Entertainment",
    "Bills",
    "Health",
    "Education",
    "Travel",
    "Other",
  ];
  const allTrends = {};

  for (const category of categories) {
    allTrends[category] = await getCategoryTrends(category, months);
  }

  return allTrends;
};

// Get monthly comparison data
export const getMonthlyComparison = async (months = 6) => {
  const data = [];
  const currentDate = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - i,
      1,
    );
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    const summary = await getMonthSummary(year, month);

    data.push({
      month: date.toLocaleString("default", { month: "short" }),
      year: year,
      income: summary.income,
      expense: summary.expense,
      balance: summary.balance,
    });
  }

  return data;
};

// ==================== DESCRIPTIONS ====================

// Save a new description (or update usage count if it already exists)
export const saveDescription = async (description) => {
  if (!description || description.trim() === "") {
    return;
  }

  const trimmedDescription = description.trim();

  // Check if description already exists
  const existing = db.getFirstSync(
    "SELECT * FROM saved_descriptions WHERE description = ?",
    [trimmedDescription],
  );

  if (existing) {
    // Update usage count and last used timestamp
    db.runSync(
      "UPDATE saved_descriptions SET usage_count = usage_count + 1, last_used = CURRENT_TIMESTAMP WHERE id = ?",
      [existing.id],
    );
  } else {
    // Insert new description
    db.runSync("INSERT INTO saved_descriptions (description) VALUES (?)", [
      trimmedDescription,
    ]);
  }
};

// Get all saved descriptions ordered by usage count and recent usage
export const getSavedDescriptions = async () => {
  const descriptions = db.getAllSync(
    "SELECT * FROM saved_descriptions ORDER BY usage_count DESC, last_used DESC LIMIT 20",
  );
  return descriptions;
};

// Delete a saved description
export const deleteDescription = async (id) => {
  db.runSync("DELETE FROM saved_descriptions WHERE id = ?", [id]);
};

// Initialize the database when the module is loaded
initDatabase();
