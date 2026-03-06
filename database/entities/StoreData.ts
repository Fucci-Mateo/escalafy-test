import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('store_data')
export class StoreData {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 100 })
  store_id!: string;

  @Column({ type: 'date' })
  date!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  revenue!: string;

  @Column({ type: 'int' })
  orders!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  fees!: string;
}
