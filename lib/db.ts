import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { GoogleAdsData } from '../database/entities/GoogleAdsData';
import { MetaAdsData } from '../database/entities/MetaAdsData';
import { Organization } from '../database/entities/Organization';
import { StoreData } from '../database/entities/StoreData';

class Database {
  private static instance: DataSource;

  public static getInstance(): DataSource {
    if (!Database.instance) {
      Database.instance = new DataSource({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        synchronize: false,
        logging: false,
        entities: [Organization, MetaAdsData, GoogleAdsData, StoreData],
      });
    }
    return Database.instance;
  }

  public static async initialize(): Promise<void> {
    const dataSource = Database.getInstance();
    if (!dataSource.isInitialized) {
      await dataSource.initialize();
      console.log('Database connected');
    }
  }
}

export const AppDataSource = Database.getInstance();
export const initializeDatabase = Database.initialize;