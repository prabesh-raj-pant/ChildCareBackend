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
    logging: process.env.NODE_ENV === "development" ? console.log : false,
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
  // Sync all models (use { alter: true } in dev, { force: false } in prod)
  await sequelize.sync({ alter: process.env.NODE_ENV === "development" });
  return sequelize;
}

export default sequelize;