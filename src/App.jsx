import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";
import "./App.css";

const categories = ["Food", "Transport", "Shopping", "Education", "Health", "Other"];

function App() {
  const [transactions, setTransactions] = useState(() => {
    return JSON.parse(localStorage.getItem("transactions")) || [];
  });

  const [budgets, setBudgets] = useState(() => {
    return JSON.parse(localStorage.getItem("budgets")) || {
      Food: 5000,
      Transport: 2000,
      Shopping: 3000,
      Education: 4000,
      Health: 2000,
      Other: 2000,
    };
  });

  const [form, setForm] = useState({
    amount: "",
    category: "Food",
    type: "expense",
    date: "",
    note: "",
  });

  useEffect(() => {
    localStorage.setItem("transactions", JSON.stringify(transactions));
    localStorage.setItem("budgets", JSON.stringify(budgets));
  }, [transactions, budgets]);

  function addTransaction(e) {
    e.preventDefault();

    if (!form.amount || !form.date || !form.note) {
      alert("Please fill all fields");
      return;
    }

    const newTransaction = {
      id: Date.now(),
      ...form,
      amount: Number(form.amount),
    };

    setTransactions([newTransaction, ...transactions]);

    setForm({
      amount: "",
      category: "Food",
      type: "expense",
      date: "",
      note: "",
    });
  }

  function deleteTransaction(id) {
    setTransactions(transactions.filter((t) => t.id !== id));
  }

  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expense;

  function getCategoryExpense(category) {
    return transactions
      .filter((t) => t.type === "expense" && t.category === category)
      .reduce((sum, t) => sum + t.amount, 0);
  }

  function calculatePulseScore() {
    if (income === 0) return 50;

    const savingsRate = Math.max(0, (income - expense) / income) * 50;

    let budgetPenalty = 0;

    categories.forEach((cat) => {
      const spent = getCategoryExpense(cat);
      const limit = budgets[cat];

      if (spent > limit) {
        budgetPenalty += 8;
      }
    });

    let score = Math.round(50 + savingsRate - budgetPenalty);

    if (score > 100) score = 100;
    if (score < 0) score = 0;

    return score;
  }

  const pulseScore = calculatePulseScore();

  const pieData = categories.map((cat) => ({
    name: cat,
    value: getCategoryExpense(cat),
  })).filter((item) => item.value > 0);

  const chartData = transactions
    .filter((t) => t.type === "expense")
    .map((t) => ({
      date: t.date,
      amount: t.amount,
    }))
    .reverse();

  const maxDaySpend = Math.max(...transactions.map((t) => t.amount), 1);

  function exportCSV() {
    const header = "Amount,Category,Type,Date,Note\n";

    const rows = transactions.map((t) =>
      `${t.amount},${t.category},${t.type},${t.date},${t.note}`
    ).join("\n");

    const blob = new Blob([header + rows], { type: "text/csv" });

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    a.click();
  }

  return (
    <div className="app">
      <h1>Expense Analytics Dashboard</h1>
      <p className="subtitle">    Track your income, expenses, budgets and financial health with interactive analytics.
</p>

      <div className="summary">
        <div className="box">
          <h3>Income</h3>
          <p>₹{income}</p>
        </div>

        <div className="box">
          <h3>Expense</h3>
          <p>₹{expense}</p>
        </div>

        <div className="box">
          <h3>Balance</h3>
          <p>₹{balance}</p>
        </div>

        <div className="box pulse">
          <h3>Pulse Score</h3>
          <p>{pulseScore}/100</p>
        </div>
      </div>

      <div className="main-grid">
        <form className="card" onSubmit={addTransaction}>
          <h2>Add Transaction</h2>

          <input
            type="number"
            placeholder="Amount"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />

          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>

          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {categories.map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
          </select>

          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />

          <input
            type="text"
            placeholder="Note"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />

          <button>Add</button>
        </form>

        <div className="card">
          <h2>Budget Goals</h2>

          {categories.map((cat) => {
            const spent = getCategoryExpense(cat);
            const limit = budgets[cat];
            const percent = Math.min((spent / limit) * 100, 100);

            return (
              <div className="budget" key={cat}>
                <div className="budget-top">
                  <span>{cat}</span>
                  <span>₹{spent} / ₹{limit}</span>
                </div>

                <div className="progress">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${percent}%`,
                      background:
                        percent < 70 ? "#22c55e" : percent < 100 ? "#eab308" : "#ef4444",
                    }}
                  ></div>
                </div>

                <input
                  type="number"
                  value={budgets[cat]}
                  onChange={(e) =>
                    setBudgets({ ...budgets, [cat]: Number(e.target.value) })
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="charts">
        <div className="card">
          <h2>Spending Trend</h2>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Area dataKey="amount" stroke="#38bdf8" fill="#38bdf8" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Category Breakdown</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} label>
                {pieData.map((_, index) => (
                  <Cell key={index} fill={["#38bdf8", "#a78bfa", "#22c55e", "#facc15", "#fb7185"][index % 5]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2>Spending Heatmap</h2>
        <div className="heatmap">
          {Array.from({ length: 31 }, (_, i) => {
            const day = i + 1;

            const spent = transactions
              .filter((t) => new Date(t.date).getDate() === day && t.type === "expense")
              .reduce((sum, t) => sum + t.amount, 0);

            const opacity = spent / maxDaySpend;

            return (
              <div
                key={day}
                className="day"
                style={{ background: `rgba(56,189,248,${opacity})` }}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2>Smart Insights</h2>
        <p>
          Your highest spending category is{" "}
          <b>
            {
              categories.reduce((max, cat) =>
                getCategoryExpense(cat) > getCategoryExpense(max) ? cat : max
              )
            }
          </b>.
        </p>
        <p>Your current savings rate is {income ? Math.round((balance / income) * 100) : 0}%.</p>
        <p>Your Pulse Score is {pulseScore}, based on savings and budget control.</p>
      </div>

      <div className="card">
        <h2>Transactions</h2>

        <button onClick={exportCSV}>Export CSV</button>

        {transactions.map((t) => (
          <div className="transaction" key={t.id}>
            <div>
              <h3>{t.note}</h3>
              <p>{t.category} • {t.date}</p>
            </div>

            <div>
              <strong className={t.type === "income" ? "income" : "expense"}>
                {t.type === "income" ? "+" : "-"}₹{t.amount}
              </strong>
              <button onClick={() => deleteTransaction(t.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;