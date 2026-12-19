import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolConfig, QueryResult } from 'pg';
import { createDatabaseConnector } from '@aws-amplifygen3/db-js';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool | null = null;
  private poolPromise: Promise<Pool> | null = null;

  /**
   * Amplify Gen 3 (backend gestionado): el deployment inyecta
   * AMPLIFY_BACKEND_BRANCH_ARN + AMPLIFY_DATABASE_HOST/PORT/NAME y
   * @aws-amplifygen3/db-js entrega credenciales de corta duración.
   * Local / docker: usa DATABASE_URL.
   */
  private async createPool(): Promise<Pool> {
    const amplHost = process.env.AMPLIFY_DATABASE_HOST;
    const amplBranch = process.env.AMPLIFY_BACKEND_BRANCH_ARN;

    let config: PoolConfig;
    if (amplHost && amplBranch) {
      const connector = createDatabaseConnector();
      const base = (await connector.pgConfig()) as PoolConfig;
      config = {
        ...base,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      };
      this.logger.log('Conectado a PostgreSQL gestionado de Amplify');
    } else {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) {
        throw new Error('DATABASE_URL no está definido y no existen variables del backend de Amplify (AMPLIFY_BACKEND_BRANCH_ARN / AMPLIFY_DATABASE_HOST)');
      }
      config = {
        connectionString,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        ssl: { rejectUnauthorized: false },
      };
    }

    const pool = new Pool(config);
    pool.on('error', (err) => this.logger.error(`Error en pool PostgreSQL: ${err.message}`));
    return pool;
  }

  private getPool(): Promise<Pool> {
    if (!this.poolPromise) {
      this.poolPromise = this.createPool().then((pool) => {
        this.pool = pool;
        return pool;
      });
    }
    return this.poolPromise;
  }

  async onModuleInit() {
    const pool = await this.getPool();
    const client = await pool.connect();
    client.release();
  }

  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end().catch(() => undefined);
      this.pool = null;
      this.poolPromise = null;
    }
  }

  async query(text: string, params?: any[]): Promise<QueryResult> {
    return (await this.getPool()).query(text, params);
  }

  async queryOne(text: string, params?: any[]) {
    const result = await (await this.getPool()).query(text, params);
    return result.rows[0] || null;
  }

  async queryMany(text: string, params?: any[]) {
    const result = await (await this.getPool()).query(text, params);
    return result.rows;
  }

  async count(text: string, params?: any[]) {
    const result = await (await this.getPool()).query(text, params);
    return parseInt(result.rows[0].count, 10);
  }

  async transaction<T>(fn: (query: (text: string, params?: any[]) => Promise<QueryResult>) => Promise<T>): Promise<T> {
    const client = await (await this.getPool()).connect();
    try {
      await client.query('BEGIN');
      const result = await fn((text: string, params?: any[]) => client.query(text, params));
      await client.query('COMMIT');
      return result;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
}
