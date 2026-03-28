import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, FileText, CheckCircle, IndianRupee, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import api from '@/lib/api';

interface DashboardStats {
  totalLeads: number;
  totalApplications: number;
  totalApproved: number;
  totalDisbursed: number;
  totalCommission: number;
  conversionRate: number;
  leadsTrend: number;
  applicationsTrend: number;
  disbursedTrend: number;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await api.get('/dashboard/stats');
      return response.data.data;
    },
  });

  const statCards = [
    {
      title: 'Total Leads',
      value: stats?.totalLeads || 0,
      icon: Users,
      trend: stats?.leadsTrend || 0,
      description: 'New leads this month',
    },
    {
      title: 'Applications',
      value: stats?.totalApplications || 0,
      icon: FileText,
      trend: stats?.applicationsTrend || 0,
      description: 'Total applications',
    },
    {
      title: 'Approved',
      value: stats?.totalApproved || 0,
      icon: CheckCircle,
      trend: stats?.conversionRate || 0,
      description: 'Approval rate',
      isPercentage: true,
    },
    {
      title: 'Commission',
      value: formatCurrency(stats?.totalCommission || 0),
      icon: IndianRupee,
      trend: stats?.disbursedTrend || 0,
      description: 'Total earnings',
      isCurrency: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your DSA management system
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {isLoading ? (
                  <div className="h-8 w-20 bg-gray-200 animate-pulse rounded" />
                ) : card.isCurrency ? (
                  card.value
                ) : (
                  card.value.toLocaleString()
                )}
                {card.isPercentage && '%'}
              </div>
              <div className="flex items-center text-xs text-muted-foreground mt-1">
                {card.trend > 0 ? (
                  <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
                ) : card.trend < 0 ? (
                  <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
                ) : null}
                <span className={card.trend > 0 ? 'text-green-500' : card.trend < 0 ? 'text-red-500' : ''}>
                  {Math.abs(card.trend)}%
                </span>
                <span className="ml-1">{card.description}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Leads</CardTitle>
            <CardDescription>Latest leads added to the system</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Lead list will be displayed here
            </p>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Performance</CardTitle>
            <CardDescription>Your monthly performance metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Performance charts will be displayed here
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
