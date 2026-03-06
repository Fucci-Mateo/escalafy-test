import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('google_ads_data')
export class GoogleAdsData {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 100 })
  account_id!: string;

  @Column({ type: 'date' })
  date!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  spend!: string;

  @Column({ type: 'int' })
  impressions!: number;
}
