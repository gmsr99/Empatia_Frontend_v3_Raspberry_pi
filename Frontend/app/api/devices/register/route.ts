import { NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import { Pool } from 'pg';
import { auth } from '@/auth';

const pool = new Pool({
  host: process.env.POSTGRES_HOST,
  port: parseInt(process.env.POSTGRES_PORT || '5433'),
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

// Gerar um token JWT para o dispositivo
async function generateDeviceToken(deviceId: string, userId: string): Promise<string> {
  const secret = new TextEncoder().encode(process.env.AUTH_SECRET || 'empatia-device-secret');

  const token = await new SignJWT({
    device_id: deviceId,
    user_id: userId,
    type: 'device_token',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('365d') // Token válido por 1 ano
    .setSubject(deviceId)
    .sign(secret);

  return token;
}

export async function POST(req: Request) {
  try {
    // Verificar autenticação
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });
    }

    const { device_id } = await req.json();

    if (!device_id) {
      return NextResponse.json({ message: 'device_id é obrigatório' }, { status: 400 });
    }

    const userId = session.user.email;
    const userName = session.user.name || 'Utilizador';

    // Gerar token JWT para o dispositivo
    const userToken = await generateDeviceToken(device_id, userId);

    const client = await pool.connect();
    try {
      // Criar tabela se não existir
      await client.query(`
        CREATE TABLE IF NOT EXISTS user_devices (
          id SERIAL PRIMARY KEY,
          device_id VARCHAR(255) UNIQUE NOT NULL,
          user_id VARCHAR(255) NOT NULL,
          user_token VARCHAR(512) NOT NULL,
          device_name VARCHAR(255) DEFAULT 'EmpatIA Device',
          status VARCHAR(50) DEFAULT 'pending_setup',
          wifi_configured BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          last_seen_at TIMESTAMP WITH TIME ZONE,
          metadata JSONB DEFAULT '{}'
        );
      `);

      // Verificar se o dispositivo já está registado
      const existingDevice = await client.query('SELECT * FROM user_devices WHERE device_id = $1', [
        device_id,
      ]);

      if (existingDevice.rows.length > 0) {
        const device = existingDevice.rows[0];

        // Se já pertence a este utilizador, atualizar o token
        if (device.user_id === userId) {
          await client.query(
            `UPDATE user_devices
             SET user_token = $1, updated_at = CURRENT_TIMESTAMP, status = 'pending_setup'
             WHERE device_id = $2`,
            [userToken, device_id]
          );

          return NextResponse.json({
            success: true,
            message: 'Dispositivo atualizado',
            user_token: userToken,
            user_id: userId,
            device_id: device_id,
          });
        } else {
          // Dispositivo pertence a outro utilizador
          return NextResponse.json(
            { message: 'Este dispositivo já está associado a outra conta' },
            { status: 409 }
          );
        }
      }

      // Registar novo dispositivo
      await client.query(
        `INSERT INTO user_devices (device_id, user_id, user_token, device_name, metadata)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          device_id,
          userId,
          userToken,
          `EmpatIA de ${userName}`,
          JSON.stringify({ registered_from: 'web_setup' }),
        ]
      );

      return NextResponse.json({
        success: true,
        message: 'Dispositivo registado com sucesso',
        user_token: userToken,
        user_id: userId,
        device_id: device_id,
      });
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Device Registration Error:', error);
    return NextResponse.json(
      { message: (error as Error).message || 'Erro ao registar dispositivo' },
      { status: 500 }
    );
  }
}

// GET para verificar estado de um dispositivo
export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ message: 'Não autenticado' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const deviceId = searchParams.get('device_id');

    if (!deviceId) {
      return NextResponse.json({ message: 'device_id é obrigatório' }, { status: 400 });
    }

    const client = await pool.connect();
    try {
      const result = await client.query(
        'SELECT device_id, user_id, status, wifi_configured, created_at, last_seen_at FROM user_devices WHERE device_id = $1 AND user_id = $2',
        [deviceId, session.user.email]
      );

      if (result.rows.length === 0) {
        return NextResponse.json({ message: 'Dispositivo não encontrado' }, { status: 404 });
      }

      return NextResponse.json(result.rows[0]);
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Device Query Error:', error);
    return NextResponse.json(
      { message: (error as Error).message || 'Erro ao consultar dispositivo' },
      { status: 500 }
    );
  }
}
