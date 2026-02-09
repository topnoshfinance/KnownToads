'use client';

import React, { useState, useEffect } from 'react';
import { Header } from '@/components/ui/Header';
import { Loading } from '@/components/ui/Loading';
import { supabase } from '@/lib/supabase';
import { Profile } from '@/types/profile';

interface StatsData {
  totalProfiles: number;
  averageNeynarScore: number;
  medianNeynarScore: number;
  neynarScoreDistribution: { range: string; count: number }[];
  topNeynarScores: { username: string; score: number; fid: number }[];
}

export default function StatsPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      setLoading(true);
      setError(null);

      // Fetch all profiles
      const { data: profiles, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      if (!profiles || profiles.length === 0) {
        setStats({
          totalProfiles: 0,
          averageNeynarScore: 0,
          medianNeynarScore: 0,
          neynarScoreDistribution: [],
          topNeynarScores: [],
        });
        return;
      }

      // Calculate Neynar score statistics
      const profilesWithScores = (profiles as Profile[]).filter(
        (p) => p.neynar_score !== null && p.neynar_score !== undefined
      );

      let averageNeynarScore = 0;
      let medianNeynarScore = 0;
      
      if (profilesWithScores.length > 0) {
        // Calculate average
        const totalScore = profilesWithScores.reduce(
          (sum, p) => sum + (p.neynar_score || 0),
          0
        );
        averageNeynarScore = totalScore / profilesWithScores.length;

        // Calculate median
        const sortedScores = profilesWithScores
          .map((p) => p.neynar_score || 0)
          .sort((a, b) => a - b);
        const mid = Math.floor(sortedScores.length / 2);
        medianNeynarScore =
          sortedScores.length % 2 === 0
            ? (sortedScores[mid - 1] + sortedScores[mid]) / 2
            : sortedScores[mid];
      }

      // Calculate distribution (exclusive upper bounds except for last bucket)
      const distribution = [
        { range: '0-0.2', min: 0, max: 0.2, count: 0, isLast: false },
        { range: '0.2-0.4', min: 0.2, max: 0.4, count: 0, isLast: false },
        { range: '0.4-0.6', min: 0.4, max: 0.6, count: 0, isLast: false },
        { range: '0.6-0.8', min: 0.6, max: 0.8, count: 0, isLast: false },
        { range: '0.8-1.0', min: 0.8, max: 1.0, count: 0, isLast: true },
      ];

      profilesWithScores.forEach((p) => {
        const score = p.neynar_score || 0;
        for (const bucket of distribution) {
          // Use exclusive upper bound except for last bucket
          const matchesRange = bucket.isLast 
            ? score >= bucket.min && score <= bucket.max
            : score >= bucket.min && score < bucket.max;
          
          if (matchesRange) {
            bucket.count++;
            break;
          }
        }
      });

      // Get top scores
      const topNeynarScores = profilesWithScores
        .sort((a, b) => (b.neynar_score || 0) - (a.neynar_score || 0))
        .slice(0, 10)
        .map((p) => ({
          username: p.username,
          score: p.neynar_score || 0,
          fid: p.fid,
        }));

      setStats({
        totalProfiles: profiles.length,
        averageNeynarScore,
        medianNeynarScore,
        neynarScoreDistribution: distribution.map((d) => ({
          range: d.range,
          count: d.count,
        })),
        topNeynarScores,
      });
    } catch (err) {
      console.error('Error fetching stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <Header />
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: 'var(--spacing-xl)',
        }}
      >
        {/* Page Header */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-2xl)' }}>
          <h1
            style={{
              fontSize: 'var(--text-4xl)',
              fontWeight: 'var(--font-bold)',
              color: 'var(--deep-blue)',
              marginBottom: 'var(--spacing-md)',
            }}
          >
            📊 KnownToads Stats
          </h1>
          <p
            style={{
              fontSize: 'var(--text-xl)',
              color: 'var(--text-secondary)',
            }}
          >
            Analytics and insights for the Toadgang community
          </p>
        </div>

        {/* Loading State */}
        {loading && <Loading />}

        {/* Error State */}
        {error && !loading && (
          <div
            style={{
              background: '#fee2e2',
              padding: 'var(--spacing-lg)',
              borderRadius: 'var(--radius-lg)',
              textAlign: 'center',
              color: '#991b1b',
            }}
          >
            <p style={{ fontWeight: 'var(--font-semibold)', marginBottom: 'var(--spacing-sm)' }}>
              Error Loading Stats
            </p>
            <p style={{ fontSize: 'var(--text-sm)' }}>{error}</p>
            <button
              onClick={fetchStats}
              className="btn-primary"
              style={{ marginTop: 'var(--spacing-md)' }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Stats Display */}
        {!loading && !error && stats && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xl)' }}>
            {/* Overview Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: 'var(--spacing-lg)',
              }}
            >
              <div className="stats-card">
                <div className="stats-card-title">Total Profiles</div>
                <div className="stats-card-value">{stats.totalProfiles}</div>
                <div className="stats-card-subtitle">Registered Toads</div>
              </div>

              <div className="stats-card">
                <div className="stats-card-title">Average Neynar Score</div>
                <div className="stats-card-value">{stats.averageNeynarScore.toFixed(3)}</div>
                <div className="stats-card-subtitle">Community Average</div>
              </div>

              <div className="stats-card">
                <div className="stats-card-title">Median Neynar Score</div>
                <div className="stats-card-value">{stats.medianNeynarScore.toFixed(3)}</div>
                <div className="stats-card-subtitle">Middle Value</div>
              </div>
            </div>

            {/* Neynar Score Distribution */}
            <div className="stats-section">
              <h2
                style={{
                  fontSize: 'var(--text-2xl)',
                  fontWeight: 'var(--font-bold)',
                  color: 'var(--deep-blue)',
                  marginBottom: 'var(--spacing-lg)',
                }}
              >
                Neynar Score Distribution
              </h2>
              <div
                style={{
                  background: 'var(--white)',
                  borderRadius: 'var(--radius-lg)',
                  padding: 'var(--spacing-lg)',
                  border: '2px solid var(--toby-blue)',
                }}
              >
                {stats.neynarScoreDistribution.map((bucket, index) => {
                  const maxCount = Math.max(...stats.neynarScoreDistribution.map((b) => b.count));
                  const percentage = maxCount > 0 ? (bucket.count / maxCount) * 100 : 0;

                  return (
                    <div
                      key={index}
                      style={{
                        marginBottom: 'var(--spacing-md)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-md)',
                      }}
                    >
                      <div
                        style={{
                          width: '80px',
                          fontSize: 'var(--text-sm)',
                          fontWeight: 'var(--font-semibold)',
                          color: 'var(--deep-blue)',
                        }}
                      >
                        {bucket.range}
                      </div>
                      <div style={{ flex: 1, position: 'relative' }}>
                        <div
                          style={{
                            height: '30px',
                            background: 'var(--ice-blue)',
                            borderRadius: 'var(--radius-md)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${percentage}%`,
                              background: 'var(--toby-blue)',
                              transition: 'width 0.5s ease',
                            }}
                          />
                        </div>
                        <div
                          style={{
                            position: 'absolute',
                            right: '8px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            fontSize: 'var(--text-sm)',
                            fontWeight: 'var(--font-semibold)',
                            color: percentage > 50 ? 'var(--white)' : 'var(--deep-blue)',
                          }}
                        >
                          {bucket.count}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Neynar Scores Leaderboard */}
            <div className="stats-section">
              <h2
                style={{
                  fontSize: 'var(--text-2xl)',
                  fontWeight: 'var(--font-bold)',
                  color: 'var(--deep-blue)',
                  marginBottom: 'var(--spacing-lg)',
                }}
              >
                🏆 Top Neynar Scores
              </h2>
              <div
                style={{
                  background: 'var(--white)',
                  borderRadius: 'var(--radius-lg)',
                  padding: 'var(--spacing-lg)',
                  border: '2px solid var(--toby-blue)',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--ice-blue)' }}>
                      <th
                        style={{
                          padding: 'var(--spacing-sm)',
                          textAlign: 'left',
                          fontSize: 'var(--text-sm)',
                          fontWeight: 'var(--font-semibold)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Rank
                      </th>
                      <th
                        style={{
                          padding: 'var(--spacing-sm)',
                          textAlign: 'left',
                          fontSize: 'var(--text-sm)',
                          fontWeight: 'var(--font-semibold)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Username
                      </th>
                      <th
                        style={{
                          padding: 'var(--spacing-sm)',
                          textAlign: 'right',
                          fontSize: 'var(--text-sm)',
                          fontWeight: 'var(--font-semibold)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Neynar Score
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.topNeynarScores.map((item, index) => (
                      <tr
                        key={item.fid}
                        style={{
                          borderBottom: '1px solid var(--ice-blue)',
                        }}
                      >
                        <td
                          style={{
                            padding: 'var(--spacing-md) var(--spacing-sm)',
                            fontSize: 'var(--text-lg)',
                            fontWeight: 'var(--font-bold)',
                            color: 'var(--deep-blue)',
                          }}
                        >
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`}
                        </td>
                        <td
                          style={{
                            padding: 'var(--spacing-md) var(--spacing-sm)',
                            fontSize: 'var(--text-base)',
                            color: 'var(--deep-blue)',
                          }}
                        >
                          <a
                            href={`/toad/${item.fid}`}
                            style={{
                              color: 'var(--toby-blue)',
                              textDecoration: 'none',
                              fontWeight: 'var(--font-semibold)',
                            }}
                          >
                            @{item.username}
                          </a>
                        </td>
                        <td
                          style={{
                            padding: 'var(--spacing-md) var(--spacing-sm)',
                            textAlign: 'right',
                            fontSize: 'var(--text-base)',
                            fontWeight: 'var(--font-semibold)',
                            color: 'var(--deep-blue)',
                          }}
                        >
                          {item.score.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Coming Soon Section */}
            <div className="stats-section">
              <h2
                style={{
                  fontSize: 'var(--text-2xl)',
                  fontWeight: 'var(--font-bold)',
                  color: 'var(--deep-blue)',
                  marginBottom: 'var(--spacing-lg)',
                }}
              >
                Coming Soon
              </h2>
              <div
                style={{
                  background: 'var(--ice-blue)',
                  borderRadius: 'var(--radius-lg)',
                  padding: 'var(--spacing-xl)',
                  textAlign: 'center',
                }}
              >
                <p style={{ fontSize: 'var(--text-lg)', color: 'var(--deep-blue)', marginBottom: 'var(--spacing-md)' }}>
                  📈 <strong>Cumulative Market Cap Tracking</strong>
                </p>
                <p style={{ fontSize: 'var(--text-lg)', color: 'var(--deep-blue)', marginBottom: 'var(--spacing-md)' }}>
                  📱 <strong>Farcaster Engagement Metrics</strong>
                </p>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  More analytics features are in development!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
