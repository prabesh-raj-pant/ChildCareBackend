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
  // Auto-sync database schema on every deployment
  // alter: true will add new columns/tables without dropping existing data
  // Set DB_SYNC_ALTER=false to disable auto-sync if needed
  const shouldAlter = process.env.DB_SYNC_ALTER !== "false"; // Default: true
  await sequelize.sync({ alter: shouldAlter });
  console.log(`Database synced (alter: ${shouldAlter})`);
  return sequelize;
}

export default sequelize;