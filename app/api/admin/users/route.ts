import { NextRequest, NextResponse } from 'next/server';
import { MongoService } from '@/lib/mongodb';

type StoredUser = {
  id: string;
  email?: string;
  name?: string;
  plan?: string;
  status?: string;
  createdAt?: string;
  user_metadata?: {
    full_name?: string;
    plan?: string;
    created_at?: string;
  };
};

function normalizeUser(user: StoredUser, blockedSet: Set<string>) {
  const plan = user.plan ?? user.user_metadata?.plan ?? 'Free';
  const isBlocked = blockedSet.has(user.id) || user.status === 'blocked';

  return {
    id: user.id,
    email: user.email ?? '',
    name: user.name ?? user.user_metadata?.full_name ?? 'Unknown User',
    plan,
    status: isBlocked ? 'blocked' : 'active',
    createdAt: user.createdAt ?? user.user_metadata?.created_at ?? new Date().toISOString(),
    lastActive: new Date().toISOString(),
  };
}

export async function GET(request: NextRequest) {
  try {
    const [adminUsers, appUsers, blockedUsers] = await Promise.all([
      MongoService.jsonGet<StoredUser[]>('admin:users'),
      MongoService.jsonGet<StoredUser[]>('users'),
      MongoService.sMembers('blocked_users'),
    ]);

    const sourceUsers = Array.isArray(appUsers) && appUsers.length > 0 ? appUsers : adminUsers;
    const blockedSet = new Set(Array.isArray(blockedUsers) ? blockedUsers : []);
    const users = Array.isArray(sourceUsers)
      ? sourceUsers
          .filter((user) => user && typeof user.id === 'string')
          .map((user) => normalizeUser(user, blockedSet))
      : [];

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Failed to fetch users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, userId, data } = body;

    switch (action) {
      case 'remove_all':
        await Promise.all([
          MongoService.jsonSet('users', '$', []),
          MongoService.jsonSet('admin:users', '$', []),
          MongoService.del('blocked_users'),
        ]);
        return NextResponse.json({ success: true, users: [] });

      case 'update_status':
        const users = (await MongoService.jsonGet<any[]>('users')) || [];
        const updatedUsers = users.map((user: any) => {
          if (user.id === userId) {
            return { ...user, status: data.status };
          }
          return user;
        });
        
        await MongoService.jsonSet('users', '$', updatedUsers);
        
        if (data.status === 'blocked') {
          await MongoService.sAdd('blocked_users', userId);
        } else {
          await MongoService.sRem('blocked_users', userId);
        }
        
        return NextResponse.json({ success: true, users: updatedUsers });

      case 'update_plan':
        const currentUsers = (await MongoService.jsonGet<any[]>('users')) || [];
        const usersWithUpdatedPlan = currentUsers.map((user: any) => {
          if (user.id === userId) {
            return {
              ...user,
              user_metadata: {
                ...(user.user_metadata || {}),
                plan: data.plan,
                updated_at: new Date().toISOString(),
              },
              plan: data.plan,
            };
          }
          return user;
        });
        
        await MongoService.jsonSet('users', '$', usersWithUpdatedPlan);
        return NextResponse.json({ success: true, users: usersWithUpdatedPlan });

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Failed to update user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}
