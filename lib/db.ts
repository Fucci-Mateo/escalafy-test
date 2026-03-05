import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { GoogleAdsData } from '../database/entities/GoogleAdsData';
import { MetaAdsData } from '../database/entities/MetaAdsData';
import { Organization } from '../database/entities/Organization';
import { StoreData } from '../database/entities/StoreData';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  synchronize: false,
  logging: false,
  entities: [Organization, MetaAdsData, GoogleAdsData, StoreData],
});

// Función para inicializar
export const initializeDatabase = async () => {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    console.log('Database connected');
  }
};