import React from 'react';
import type { OverviewResponse } from '../types';

interface DiagnosticsPageProps {
  data: OverviewResponse;
}

export const DiagnosticsPage: React.FC<DiagnosticsPageProps> = ({ data }) => {
  const { pvStrings, phases, battery, system, summary, devices } = data;

  return (
    <div className="space-y-6">
      <section className="scada-panel overflow-hidden">
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            Telemetri Listrik 3-Fasa (L1 / L2 / L3)
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Pembacaan tegangan AC, arus, daya beban, dan generator per fasa
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr
                className="border-b text-xs"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                }}
              >
                <th className="px-5 py-3 font-semibold">Fasa</th>
                <th className="px-5 py-3 font-semibold">AC Voltage (V)</th>
                <th className="px-5 py-3 font-semibold">AC Current (A)</th>
                <th className="px-5 py-3 font-semibold">Load Voltage (V)</th>
                <th className="px-5 py-3 font-semibold">Load Power (W)</th>
                <th className="px-5 py-3 font-semibold">Gen Voltage (V)</th>
                <th className="px-5 py-3 font-semibold">Gen Power (W)</th>
              </tr>
            </thead>
            <tbody className="divide-y font-data" style={{ borderColor: 'var(--border-hairline)' }}>
              {phases.map((p) => (
                <tr key={p.phase} style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="px-5 py-3 font-sans font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {p.phase}
                  </td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-secondary)' }}>
                    {p.gridVoltageV.toFixed(2)}
                  </td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-secondary)' }}>
                    {p.gridCurrentA.toFixed(2)}
                  </td>
                  <td className="px-5 py-3 font-semibold" style={{ color: 'var(--accent-load)' }}>
                    {p.loadVoltageV.toFixed(2)}
                  </td>
                  <td className="px-5 py-3 font-bold" style={{ color: 'var(--text-primary)' }}>
                    {p.loadPowerW}
                  </td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-muted)' }}>
                    {p.genVoltageV.toFixed(2)}
                  </td>
                  <td className="px-5 py-3" style={{ color: 'var(--text-muted)' }}>
                    {p.genPowerW}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="scada-panel overflow-hidden">
          <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Input String Solar PV (MPPT)
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Tegangan DC, arus DC, dan daya sesaat masing-masing string PV
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="px-5 py-2.5 font-semibold">String</th>
                  <th className="px-5 py-2.5 font-semibold">Voltage (V)</th>
                  <th className="px-5 py-2.5 font-semibold">Current (A)</th>
                  <th className="px-5 py-2.5 font-semibold">Power (W)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-data" style={{ borderColor: 'var(--border-hairline)' }}>
                {pvStrings.map((s) => (
                  <tr key={s.index} style={{ borderColor: 'var(--border-hairline)' }}>
                    <td className="px-5 py-2.5 font-sans font-semibold" style={{ color: 'var(--text-primary)' }}>
                      PV{s.index}
                    </td>
                    <td className="px-5 py-2.5 font-semibold" style={{ color: 'var(--accent-solar)' }}>
                      {s.voltageV.toFixed(2)}
                    </td>
                    <td className="px-5 py-2.5" style={{ color: 'var(--text-secondary)' }}>
                      {s.currentA.toFixed(2)}
                    </td>
                    <td className="px-5 py-2.5 font-bold" style={{ color: 'var(--text-primary)' }}>
                      {s.powerW}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="scada-panel p-5">
          <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            Kesehatan Baterai & BMS
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Parameter aktual inverter dan laporan BMS lithium
          </p>
          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {[
              ['SOC / BMS', `${battery.soc}% / ${battery.bmsSoc}%`, 'var(--accent-emerald)'],
              ['Suhu Baterai', `${battery.temperatureC.toFixed(1)} °C`, 'var(--text-primary)'],
              ['Tegangan / BMS', `${battery.voltageV.toFixed(2)}V / ${battery.bmsVoltageV.toFixed(2)}V`, 'var(--text-primary)'],
              ['Arus Total / BMS', `${battery.currentA.toFixed(2)}A / ${battery.bmsCurrentA}A`, 'var(--text-primary)'],
              ['Kapasitas Rated', `${battery.ratedCapacityAh} Ah`, 'var(--text-primary)'],
              ['Charge Limit', `${battery.chargeVoltageV.toFixed(2)} V`, 'var(--text-primary)'],
              ['Charge Harian / Total', `${summary.dailyChargeKwh.toFixed(1)} / ${summary.totalChargeKwh.toFixed(1)} kWh`, 'var(--text-secondary)'],
              ['Discharge Harian / Total', `${summary.dailyDischargeKwh.toFixed(1)} / ${summary.totalDischargeKwh.toFixed(1)} kWh`, 'var(--text-secondary)'],
            ].map(([label, val, col]) => (
              <div
                key={label}
                className="flex justify-between border-b pb-2"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
                <dd className="font-data font-semibold" style={{ color: col }}>
                  {val}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="scada-panel p-5">
        <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
          Perangkat & Versi Firmware
        </h3>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5 text-sm">
            {devices.map((d) => (
              <div key={d.deviceSn} className="scada-inset px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {d.deviceType === 'INVERTER'
                      ? 'Inverter 20K'
                      : d.deviceType === 'COLLECTOR'
                        ? 'Logger WiFi'
                        : d.deviceType}
                  </div>
                  <div className="text-xs font-data" style={{ color: 'var(--text-muted)' }}>
                    SN: {d.deviceSn} • Product: {d.productId}
                  </div>
                </div>
                <span
                  className="text-xs font-data font-semibold px-2.5 py-0.5 rounded-full border"
                  style={
                    d.connectStatus === 1
                      ? {
                          backgroundColor: 'var(--accent-emerald-bg)',
                          borderColor: 'var(--accent-emerald-border)',
                          color: 'var(--accent-emerald)',
                        }
                      : {
                          backgroundColor: 'var(--accent-danger-bg)',
                          borderColor: 'var(--accent-danger-border)',
                          color: 'var(--accent-danger)',
                        }
                  }
                >
                  {d.connectStatus === 1 ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>
            ))}
          </div>
          <dl className="scada-inset grid grid-cols-2 gap-4 text-sm p-4">
            <div>
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Firmware MAIN</dt>
              <dd className="font-data font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {system.firmwareMain}
              </dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Firmware HMI</dt>
              <dd className="font-data font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {system.firmwareHmi}
              </dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Protokol</dt>
              <dd className="font-data font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {system.protocolVersion}
              </dd>
            </div>
            <div>
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Suhu AC Inverter</dt>
              <dd className="font-data font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                {system.acTemperatureC.toFixed(1)} °C
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
};
