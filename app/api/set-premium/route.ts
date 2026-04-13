import { NextRequest, NextResponse } from 'next/server';
import { MongoService } from '@/lib/mongodb';

type AppUser = {
  id: string;
  email: string;
  passwordHash: string;
  user_metadata?: Record<string, unknown>;
};

export async function POST(request: NextRequest) {
  try {
    const { userId, isPremium, plan, paymentId } = await request.json();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const users = (await MongoService.jsonGet<AppUser[]>('users')) || [];
    const index = users.findIndex((u) => u.id === userId);

    if (index === -1) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const now = new Date().toISOString();
    const target = users[index];
    const mergedMetadata = {
      ...(target.user_metadata || {}),
      isPremium: Boolean(isPremium),
      is_premium: Boolean(isPremium),
      plan: plan || (isPremium ? 'Premium' : 'Free'),
      payment_id: paymentId || null,
      updated_at: now,
    };
    users[index] = { ...target, user_metadata: mergedMetadata };
    await MongoService.jsonSet('users', '$', users);

    return NextResponse.json({ 
      success: true, 
      message: `Premium status updated to ${isPremium}`,
      user: {
        id: users[index].id,
        email: users[index].email,
        user_metadata: users[index].user_metadata,
      },
    });
  } catch (error) {
    console.error('Error in set-premium API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
