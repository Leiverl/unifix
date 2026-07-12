'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

interface TopAssetsChartProps {
  data: Array<{ label: string; ticketCount?: number; count?: number }>
}

export function TopAssetsChart({ data }: TopAssetsChartProps) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="assetBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(120,113,108,.12)" strokeDasharray="3 3" />
        <XAxis dataKey="label" tick={{ fill: '#78716c', fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#78716c', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            background: '#ffffff',
            border: '1px solid #e5e0da',
            borderRadius: '8px',
            color: '#1c1917',
            fontSize: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,.08)',
          }}
        />
        <Bar dataKey="ticketCount" fill="url(#assetBar)" radius={[6, 6, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  )
}
