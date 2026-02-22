import { getDashboardData } from '@/lib/github-api';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const forceSync = searchParams.get('sync') === 'true';
        const data = await getDashboardData(forceSync);
        return NextResponse.json(data);
    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message || 'Failed to fetch git data' }, { status: 500 });
    }
}
