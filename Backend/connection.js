import dotenv from "dotenv";
dotenv.config();

import { Sequelize } from "sequelize";

// Ensure password is always a string (PostgreSQL SCRAM auth requires it)
const dbPassword = String(process.env.DB_PASSWORD || "");

const sequelize = new Sequelize(
  process.env.DB_NAME || "childcareapp",
  process.env.DB_USER || "postgres",
  dbPassword,
  {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    dialect: "postgres",
    logging: false, // Set to console.log to debug SQL queries
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

export async function connectPostgres() {
  await sequelize.authenticate();
  // Sync models: use { alter: true } only when schema changes, { force: false } for production
  // Set to false for normal operation to avoid verbose output
  await sequelize.sync({ alter: false });
  return sequelize;
}

export default sequelize;