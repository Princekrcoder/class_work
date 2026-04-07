const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const port = 3001;
const JWT_SECRET = "your_jwt_secret_key";

app.use(cors());
app.use(bodyParser.json());

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "1900146",
});

db.getConnection((err, connection) => {
  if (err) {
    console.error("MySQL connection failed:", err);
    return;
  }
  console.log("MySQL Connected");

  connection.query("CREATE DATABASE IF NOT EXISTS crud_db", (err) => {
    if (err) throw err;
    connection.query("USE crud_db", (err) => {
      if (err) throw err;

      const createUsersTable = `
                CREATE TABLE IF NOT EXISTS users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    email VARCHAR(255) NOT NULL,
                    age INT NOT NULL
                )
            `;

      const createAdminsTable = `
                CREATE TABLE IF NOT EXISTS admins (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    username VARCHAR(255) NOT NULL UNIQUE,
                    email VARCHAR(255) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL
                )
            `;

      connection.query(createUsersTable, (err) => {
        if (err) throw err;
        connection.query(createAdminsTable, (err) => {
          connection.release();
          if (err) throw err;
          console.log("Database tables ready");
        });
      });
    });
  });
});

app.post("/mysql/register", async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql =
      "INSERT INTO crud_db.admins (username, email, password) VALUES (?, ?, ?)";
    db.query(sql, [username, email, hashedPassword], (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY")
          return res
            .status(400)
            .json({ error: "Username or Email already exists" });
        return res.status(500).json(err);
      }
      res.status(201).json({ message: "User registered successfully" });
    });
  } catch (err) {
    res.status(500).json(err);
  }
});

app.post("/mysql/login", (req, res) => {
  const { username, password } = req.body;
  const sql = "SELECT * FROM crud_db.admins WHERE username = ?";
  db.query(sql, [username], async (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0)
      return res.status(401).json({ error: "Invalid username or password" });

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ error: "Invalid username or password" });

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: "1h" }
    );
    res.json({ token, username: user.username });
  });
});

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token)
    return res.status(401).json({ error: "No token provided, access denied" });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid or expired token" });
    req.user = user;
    next();
  });
};

app.get("/mysql/users", authenticateToken, (req, res) => {
  const sql = "SELECT * FROM crud_db.users";
  db.query(sql, (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

app.post("/mysql/users", authenticateToken, (req, res) => {
  const { name, email, age } = req.body;
  const sql = "INSERT INTO crud_db.users (name, email, age) VALUES (?, ?, ?)";
  db.query(sql, [name, email, age], (err, result) => {
    if (err) return res.status(500).send(err);
    res.status(201).json({ id: result.insertId, name, email, age });
  });
});

app.put("/mysql/users/:id", authenticateToken, (req, res) => {
  const { name, email, age } = req.body;
  const id = req.params.id;
  const sql =
    "UPDATE crud_db.users SET name = ?, email = ?, age = ? WHERE id = ?";
  db.query(sql, [name, email, age, id], (err, result) => {
    if (err) return res.status(500).send(err);
    res.json({ id, name, email, age });
  });
});

app.delete("/mysql/users/:id", authenticateToken, (req, res) => {
  const id = req.params.id;
  const sql = "DELETE FROM crud_db.users WHERE id = ?";
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).send(err);
    res.json({ message: "User deleted" });
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`MySQL Backend running on http://127.0.0.1:${port}`);
});
