const express = require("express");
const path = require("path");
const { open } = require("sqlite");
const sqlite3 = require("sqlite3");
const bcrypt = require("bcrypt");
const app = express();
app.use(express.json());

const dbPath = path.join(__dirname, "userData.db");
let db = null;

const initializeDBServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });
    app.listen(3000, () => {
      console.log("Server Is Running At http://localhost:3000");
    });
  } catch (e) {
    console.log(`DB Error:${e.message}`);
  }
};
initializeDBServer();

//API Register

app.post("/register", async (request, response) => {
  const { username, name, password, gender, location } = request.body;

  let hashedPassword = await bcrypt.hash(password, 10);
  const preUserQuery = `
  SELECT * FROM user WHERE username = '${username}'
  `;
  let userData = await db.get(preUserQuery);
  if (userData === undefined) {
    let postNewUserQuery = `
            INSERT INTO
            user (username,name,password,gender,location)
            VALUES (
                '${username}',
                '${name}',
                '${hashedPassword}',
                '${gender}',
                '${location}'
            );`;
    if (password.length < 5) {
      response.status(400);
      response.send("Password is too short");
    } else {
      let newUserDetails = await db.run(postNewUserQuery);
      response.status(200);
      response.send("User created successfully");
    }
  } else {
    response.status(400);
    response.send("User already exists");
  }
});

//API LOGIN

app.post("/login", async (request, response) => {
  const { username, password } = request.body;
  const userQuery = `SELECT * FROM user WHERE username = '${username}'`;
  const dbuser = await db.get(userQuery);

  if (dbuser === undefined) {
    response.status(400);
    response.send("Invalid user");
  } else {
    const isComparePassword = await bcrypt.compare(password, dbuser.password);
    if (isComparePassword === true) {
      response.status(200);
      response.send("Login success!");
    } else {
      response.status(400);
      response.send("Invalid password");
    }
  }
});

// API change-password

app.put("/change-password", async (request, response) => {
  const { username, oldPassword, newPassword } = request.body;
  const getUserDataQuery = `
  SELECT * FROM user WHERE username = '${username}'`;

  const dbuser = await db.get(getUserDataQuery);

  const isComparePassword = await bcrypt.compare(oldPassword, dbuser.password);
  if (isComparePassword === true) {
    if (newPassword.length < 5) {
      response.status(400);
      response.send("Password is too short");
    } else {
      const encryptedPassword = await bcrypt.hash(newPassword, 10);
      const updatePasswordQuery = `
        UPDATE user
        SET
        password = '${encryptedPassword}'
        WHERE username = '${username}'`;
      await db.run(updatePasswordQuery);

      response.status(200);
      response.send("Password updated");
    }
  } else {
    response.status(400);
    response.send("Invalid current password");
  }
});
module.exports = app;
