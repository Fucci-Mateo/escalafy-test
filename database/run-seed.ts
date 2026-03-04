import { Pool } from "pg";
import * as fs from "fs";
import * as dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function main() {
  const sql = fs.readFileSync("./database/seed.sql", "utf8");
  try {
    console.log("Seeding Database...");
    await pool.query(sql);
    console.log("Seed executed successfully.");
  } catch (error) {
    console.error("Error executing seed:", error);
  } finally {
    await pool.end();
  }
}

main();
