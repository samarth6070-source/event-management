import { NextRequest, NextResponse } from 'next/server';
import { MongoService } from '@/lib/mongodb';

type AppUser = {
  id: string;
  email: string;
  user_metadata?: Record<string, unknown>;
};

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const users = (await MongoService.jsonGet<AppUser[]>('users')) || [];
    const user = users.find((u) => u.id === userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const isPremium = Boolean(user.user_metadata?.isPremium ?? user.user_metadata?.is_premium ?? false);

    return NextResponse.json({
      success: true,
      isPremium,
      userId: user.id,
      email: user.email
    });

  } catch (error) {
    console.error('Error checking premium status:', error);
    return NextResponse.json(
      { error: 'Failed to check premium status' },
      { status: 500 }
    );
  }
}
