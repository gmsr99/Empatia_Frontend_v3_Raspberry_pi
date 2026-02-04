import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.POSTGRES_HOST,
  port: parseInt(process.env.POSTGRES_PORT || '5433'),
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

export async function POST(req: Request) {
  try {
    const { device_id, user_token } = await req.json();

    if (!device_id || !user_token) {
      return NextResponse.json(
        { valid: false, message: 'device_id e user_token são obrigatórios' },
        { status: 400 }
      );
    }

    // Verificar JWT
    const secret = new TextEncoder().encode(process.env.AUTH_SECRET || 'empatia-device-secret');

    try {
      const { payload } = await jwtVerify(user_token, secret);

      // Verificar se o device_id no token corresponde ao fornecido
      if (payload.device_id !== device_id) {
        return NextResponse.json(
          { valid: false, message: 'Token não corresponde ao dispositivo' },
          { status: 401 }
        );
      }

      // Verificar na base de dados
      const client = await pool.connect();
      try {
        const result = await client.query(
          'SELECT * FROM user_devices WHERE device_id = $1 AND user_token = $2',
          [device_id, user_token]
        );

        if (result.rows.length === 0) {
          return NextResponse.json(
            { valid: false, message: 'Dispositivo não encontrado ou token inválido' },
            { status: 401 }
          );
        }

        const device = result.rows[0];

        // Atualizar last_seen_at e status
        await client.query(
          `UPDATE user_devices
           SET last_seen_at = CURRENT_TIMESTAMP,
               status = 'active',
               wifi_configured = true
           WHERE device_id = $1`,
          [device_id]
        );

        // Buscar dados do utilizador
        const userResult = await client.query(
          'SELECT id, name, email FROM users WHERE email = $1',
          [device.user_id]
        );

        const user = userResult.rows[0] || { email: device.user_id };

        return NextResponse.json({
          valid: true,
          device: {
            device_id: device.device_id,
            device_name: device.device_name,
            status: 'active',
          },
          user: {
            user_id: device.user_id,
            name: user.name || 'Utilizador',
            email: user.email,
          },
        });
      } finally {
        client.release();
      }
    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return NextResponse.json(
        { valid: false, message: 'Token inválido ou expirado' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Validation Error:', error);
    return NextResponse.json(
      { valid: false, message: (error as Error).message || 'Erro ao validar' },
      { status: 500 }
    );
  }
}

// GET para verificar saúde da API (a Pi pode usar para testar conectividade)
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'EmpatIA Device Validation API',
    timestamp: new Date().toISOString(),
  });
}
