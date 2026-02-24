import { query } from '../models/db';
import { wsService } from './websocketService';

interface CreateAlertParams {
  type: string;
  severity: 'info' | 'warning' | 'critical';
  sourceType: string;
  sourceId: string;
  title: string;
  description: string;
  value?: number;
  threshold?: number;
}

class AlertService {
  private recentAlerts: Map<string, number> = new Map();

  async createAlert(params: CreateAlertParams): Promise<void> {
    const dedupeKey = `${params.type}-${params.sourceId}`;
    const now = Date.now();
    const lastAlert = this.recentAlerts.get(dedupeKey);

    // Deduplicate: only create alert every 5 minutes per source
    if (lastAlert && now - lastAlert < 300000) return;
    this.recentAlerts.set(dedupeKey, now);

    const result = await query(
      `INSERT INTO alerts (type, severity, source_type, source_id, title, description, value, threshold)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [params.type, params.severity, params.sourceType, params.sourceId,
       params.title, params.description, params.value, params.threshold]
    );

    const alert = result.rows[0];
    wsService.emit('new_alert', alert);

    // Schedule escalation
    setTimeout(() => this.escalateAlert(alert.id, 2), 5 * 60 * 1000);
    setTimeout(() => this.escalateAlert(alert.id, 3), 15 * 60 * 1000);
  }

  private async escalateAlert(alertId: number, level: number): Promise<void> {
    const result = await query(
      `UPDATE alerts SET escalation_level = $1
       WHERE id = $2 AND status = 'active' AND escalation_level < $1 RETURNING id`,
      [level, alertId]
    );
    if (result.rows.length > 0) {
      wsService.emit('alert_escalated', { alertId, level });
    }
  }

  async acknowledgeAlert(alertId: number, userId: number): Promise<void> {
    await query(
      `UPDATE alerts SET status = 'acknowledged', acknowledged_by = $1, acknowledged_at = NOW(),
       response_time_minutes = ROUND(EXTRACT(EPOCH FROM (NOW() - created_at)) / 60)
       WHERE id = $2`,
      [userId, alertId]
    );
    wsService.emit('alert_acknowledged', { alertId });
  }

  async resolveAlert(alertId: number, userId: number): Promise<void> {
    await query(
      `UPDATE alerts SET status = 'resolved', resolved_by = $1, resolved_at = NOW()
       WHERE id = $2`,
      [userId, alertId]
    );
    wsService.emit('alert_resolved', { alertId });
  }
}

export const alertService = new AlertService();
