import { useMemo, useState } from 'react'

type AnalyzeBiasResponse = {
  status: 'success' | 'error'
  audit_parameters: {
    total_records_analyzed: number
    sensitive_attribute_tested: string
    target_variable: string
  }
  findings: {
    group_outcome_rates: Record<string, number>
    disparate_impact_ratio: number | null
    four_fifths_rule_status: string
    automated_recommendation: string
  }
}

export default function DashboardPage() {
  const attributeOptions = useMemo(
    () => [
      { label: 'Gender', value: 'Driver_Gender' },
      { label: 'Socio-Economic Status', value: 'Proxy_SES' },
    ],
    [],
  )

  const [selectedAttribute, setSelectedAttribute] = useState(
    attributeOptions[0]?.value ?? 'Driver_Gender',
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AnalyzeBiasResponse | null>(null)

  const recentFlaggedRecords = useMemo(
    () => [
      {
        date: '2026-04-20',
        naka: 'NH-48 Checkpoint 3',
        vehicle: 'Two-wheeler',
        fine: '₹500',
        flag: 'Yes',
      },
      {
        date: '2026-04-19',
        naka: 'Ring Road - Sector 14',
        vehicle: 'Hatchback',
        fine: '₹1,000',
        flag: 'Yes',
      },
      {
        date: '2026-04-18',
        naka: 'Old City Gate',
        vehicle: 'Auto-rickshaw',
        fine: '₹300',
        flag: 'No',
      },
      {
        date: '2026-04-17',
        naka: 'Airport Link Road',
        vehicle: 'SUV',
        fine: '₹2,000',
        flag: 'Yes',
      },
      {
        date: '2026-04-16',
        naka: 'Central Market Junction',
        vehicle: 'Truck',
        fine: '₹1,500',
        flag: 'No',
      },
    ],
    [],
  )

  const downloadRecentRecordsCsv = () => {
    const headers = ['Date', 'Naka', 'Vehicle', 'Fine', 'AI Bias Flag']
    const rows = recentFlaggedRecords.map((r) => [
      r.date,
      r.naka,
      r.vehicle,
      r.fine,
      r.flag,
    ])

    const escapeCell = (v: string) => `"${v.replaceAll('"', '""')}"`
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => escapeCell(String(cell))).join(','))
      .join('\r\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `flagged-records-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const runAnalysis = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/analyze-bias?attribute=${encodeURIComponent(selectedAttribute)}`,
      )
      if (!res.ok) {
        const maybeJson = await res.json().catch(() => null)
        const detail =
          typeof maybeJson?.detail === 'string'
            ? maybeJson.detail
            : `Request failed (${res.status})`
        throw new Error(detail)
      }
      const data = (await res.json()) as AnalyzeBiasResponse
      setResult(data)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      setError(message)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-lg font-semibold">Bias Audit Dashboard</div>
          <div className="text-sm text-gray-600">
            Review fairness indicators and flagged enforcement patterns.
          </div>
        </div>

        <div className="text-sm text-gray-700">
          Reporting Window: <span className="font-semibold">Last 30 Days</span>
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white shadow-sm border border-gray-200 p-4">
          <div className="text-xs uppercase tracking-wide text-gray-600">
            Total e-Challans Analyzed
          </div>
          <div className="mt-2 text-2xl font-semibold">
            {result?.audit_parameters.total_records_analyzed?.toLocaleString?.() ??
              '—'}
          </div>
          <div className="mt-2 text-xs text-gray-600 border-l-4 border-[#FF9933] pl-2">
            Updated from latest dataset load
          </div>
        </div>

        <div className="bg-white shadow-sm border border-gray-200 p-4">
          <div className="text-xs uppercase tracking-wide text-gray-600">
            Current Disparate Impact Score
          </div>
          <div
            className={[
              'mt-2 text-2xl font-semibold',
              result?.findings.disparate_impact_ratio != null &&
              result.findings.disparate_impact_ratio < 0.8
                ? 'text-red-700'
                : 'text-emerald-700',
            ].join(' ')}
          >
            {result?.findings.disparate_impact_ratio ?? '—'}
          </div>
          <div
            className={[
              'mt-2 text-xs text-gray-600 border-l-4 pl-2',
              result?.findings.four_fifths_rule_status?.includes('RED')
                ? 'border-red-600'
                : 'border-[#138808]',
            ].join(' ')}
          >
            {result?.findings.four_fifths_rule_status ??
              'Run the audit to compute parity status.'}
          </div>
        </div>

        <div className="bg-white shadow-sm border border-gray-200 p-4">
          <div className="text-xs uppercase tracking-wide text-gray-600">
            Flagged Checkpoints
          </div>
          <div className="mt-2 text-2xl font-semibold">3</div>
          <div className="mt-2 text-xs text-gray-600 border-l-4 border-[#138808] pl-2">
            Requires supervisory review
          </div>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 bg-white shadow-sm border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-200">
            <div className="text-sm font-semibold">Audit Configuration</div>
            <div className="text-xs text-gray-600">
              Select protected attribute and run analysis.
            </div>
          </div>

          <div className="p-4">
            <label className="block text-sm font-semibold text-gray-800">
              Select Protected Attribute
            </label>
            <select
              value={selectedAttribute}
              onChange={(e) => setSelectedAttribute(e.target.value)}
              className="mt-2 w-full border border-gray-300 rounded-sm px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
            >
              {attributeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={runAnalysis}
              disabled={loading}
              className="mt-4 w-full bg-[#1D4ED8] text-white text-sm font-semibold px-4 py-2 rounded-sm hover:bg-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40"
            >
              {loading ? 'Running…' : 'Run Analysis'}
            </button>

            {error ? (
              <div className="mt-3 text-xs text-red-700 border border-red-200 bg-red-50 px-3 py-2">
                {error}
              </div>
            ) : null}

            {result ? (
              <div className="mt-3 text-xs text-gray-700 border border-gray-200 bg-gray-50 px-3 py-2 leading-relaxed">
                <div className="font-semibold">Recommendation</div>
                <div>{result.findings.automated_recommendation}</div>
              </div>
            ) : null}

            <div className="mt-4 text-xs text-gray-600 leading-relaxed">
              Note: Results are indicative and must be interpreted with domain
              context. This tool supports audit and oversight workflows.
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white shadow-sm border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">
                Enforcement Rate by Group
              </div>
              <div className="text-xs text-gray-600">
                Placeholder bar chart (for reporting view).
              </div>
            </div>
            <div className="text-xs text-gray-600">Unit: proportion</div>
          </div>

          <div className="p-4">
            <div className="h-52 border border-gray-200 bg-gray-50 rounded-sm p-4">
              {result ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries(result.findings.group_outcome_rates).map(
                    ([group, rate]) => (
                      <div
                        key={group}
                        className="border border-gray-200 bg-white px-3 py-2"
                      >
                        <div className="text-xs text-gray-600">{group}</div>
                        <div className="text-sm font-semibold">{rate}</div>
                      </div>
                    ),
                  )}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-gray-600">
                  Run the audit to load outcome rates by group.
                </div>
              )}
            </div>

            <div className="mt-3 text-xs text-gray-600">
              Source: FastAPI `GET /analyze-bias` (via Vite proxy `/api`).
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 bg-white shadow-sm border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">Recent Flagged Records</div>
            <div className="text-xs text-gray-600">
              Dense tabular view for review and documentation.
            </div>
          </div>
          <button
            type="button"
            onClick={downloadRecentRecordsCsv}
            className="text-xs font-semibold px-3 py-1.5 border border-gray-300 rounded-sm bg-white hover:bg-gray-50"
          >
            Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-100">
              <tr className="text-left text-xs uppercase tracking-wide text-gray-700">
                <th className="px-4 py-2 border-b border-gray-200">Date</th>
                <th className="px-4 py-2 border-b border-gray-200">
                  Location (Naka)
                </th>
                <th className="px-4 py-2 border-b border-gray-200">
                  Vehicle Type
                </th>
                <th className="px-4 py-2 border-b border-gray-200">
                  Fine Amount
                </th>
                <th className="px-4 py-2 border-b border-gray-200">
                  AI Bias Flag
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recentFlaggedRecords.map((row, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-4 py-2 whitespace-nowrap">{row.date}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{row.naka}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{row.vehicle}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{row.fine}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <span
                      className={
                        row.flag === 'Yes'
                          ? 'font-semibold text-red-700'
                          : 'text-gray-700'
                      }
                    >
                      {row.flag}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-sm">
          <div className="text-xs text-gray-600">
            Showing <span className="font-semibold">1</span>–
            <span className="font-semibold">5</span> of{' '}
            <span className="font-semibold">24</span> records
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="text-xs font-semibold px-3 py-1.5 border border-gray-300 rounded-sm bg-white hover:bg-gray-50"
            >
              Previous
            </button>
            <button
              type="button"
              className="text-xs font-semibold px-3 py-1.5 border border-gray-300 rounded-sm bg-white hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

