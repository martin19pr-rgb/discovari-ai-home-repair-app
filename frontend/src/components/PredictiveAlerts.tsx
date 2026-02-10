import { useState, useEffect } from "react";
import {
  AlertCircle,
  Clock,
  Lightbulb,
  CheckCircle,
  X,
  Bell,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

export interface PredictiveAlert {
  id: string;
  user_id: string;
  alert_type: "preventive" | "seasonal" | "history_based" | "pattern_detected";
  category: string;
  risk_description: string;
  risk_level: "low" | "medium" | "high" | "critical";
  predicted_timeframe: string;
  recommended_actions: string[];
  confidence_score: number;
  is_read: boolean;
  is_dismissed: boolean;
  created_at: string;
  expires_at?: string;
}

interface PredictiveAlertsProps {
  userId: string;
  onBookContractor?: (category: string) => void;
}

export const PredictiveAlerts: React.FC<PredictiveAlertsProps> = ({
  userId,
  onBookContractor,
}) => {
  const [alerts, setAlerts] = useState<PredictiveAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "active" | "dismissed">(
    "active",
  );

  useEffect(() => {
    fetchAlerts();
    // Refresh alerts every 5 minutes
    const interval = setInterval(fetchAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [userId]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/ai/maintenance/alerts/${userId}`);
      const data = await response.json();

      if (data.success) {
        setAlerts(data.alerts);
      }
    } catch (error) {
      console.error("Error fetching alerts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (alertId: string) => {
    try {
      const response = await fetch("/api/ai/maintenance/mark-alert-read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId, userId }),
      });

      if (response.ok) {
        setAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, is_read: true } : a)),
        );
      }
    } catch (error) {
      console.error("Error marking alert as read:", error);
    }
  };

  const handleDismiss = async (alertId: string) => {
    try {
      const response = await fetch("/api/ai/maintenance/dismiss-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId }),
      });

      if (response.ok) {
        setAlerts((prev) =>
          prev.map((a) =>
            a.id === alertId ? { ...a, is_dismissed: true } : a,
          ),
        );
        toast({
          title: "Alert dismissed",
          description: "You can enable it again in settings",
        });
      }
    } catch (error) {
      console.error("Error dismissing alert:", error);
    }
  };

  const handleBookContractor = async (category: string, alertId: string) => {
    // Log this action for analytics
    await fetch("/api/ai/maintenance/log-alert-action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        alertId,
        userId,
        actionType: "book_contractor",
        actionData: { category },
      }),
    }).catch(console.error);

    if (onBookContractor) {
      onBookContractor(category);
    } else {
      // Navigate to booking page
      window.location.href = `/book-contractor?category=${encodeURIComponent(category)}`;
    }
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === "active") return !alert.is_dismissed;
    if (filter === "dismissed") return alert.is_dismissed;
    return true;
  });

  const unreadCount = alerts.filter(
    (a) => !a.is_read && !a.is_dismissed,
  ).length;

  return (
    <div className="w-full max-w-4xl mx-auto p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Bell className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">
            Maintenance Predictions
          </h2>
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white px-2 py-1 rounded-full text-sm font-semibold">
              {unreadCount}
            </span>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200">
        <button
          onClick={() => setFilter("active")}
          className={`px-4 py-2 font-medium border-b-2 transition ${
            filter === "active"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-600 hover:text-gray-900"
          }`}
        >
          Active ({alerts.filter((a) => !a.is_dismissed).length})
        </button>
        <button
          onClick={() => setFilter("dismissed")}
          className={`px-4 py-2 font-medium border-b-2 transition ${
            filter === "dismissed"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-600 hover:text-gray-900"
          }`}
        >
          Dismissed ({alerts.filter((a) => a.is_dismissed).length})
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="text-center py-8 text-gray-500">
          Loading maintenance predictions...
        </div>
      )}

      {/* Empty state */}
      {!loading && filteredAlerts.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">
            {filter === "active"
              ? "No maintenance alerts at this time"
              : "No dismissed alerts"}
          </p>
          <p className="text-gray-500 text-sm mt-1">
            We'll notify you when maintenance is needed
          </p>
        </div>
      )}

      {/* Alerts list */}
      <div className="space-y-4">
        {filteredAlerts.map((alert) => (
          <AlertCard
            key={alert.id}
            alert={alert}
            isExpanded={expandedAlertId === alert.id}
            onToggleExpand={() =>
              setExpandedAlertId(expandedAlertId === alert.id ? null : alert.id)
            }
            onMarkRead={handleMarkRead}
            onDismiss={handleDismiss}
            onBookContractor={handleBookContractor}
          />
        ))}
      </div>
    </div>
  );
};

interface AlertCardProps {
  alert: PredictiveAlert;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
  onBookContractor: (category: string, alertId: string) => void;
}

const AlertCard: React.FC<AlertCardProps> = ({
  alert,
  isExpanded,
  onToggleExpand,
  onMarkRead,
  onDismiss,
  onBookContractor,
}) => {
  const riskColor = getRiskLevelColor(alert.risk_level);
  const riskIcon = getRiskIcon(alert.risk_level);
  const typeIcon = getAlertTypeIcon(alert.alert_type);

  const handleCardClick = () => {
    if (!alert.is_read) {
      onMarkRead(alert.id);
    }
    onToggleExpand();
  };

  return (
    <div
      className={`border-l-4 rounded-lg shadow-sm transition ${
        !alert.is_read
          ? "bg-blue-50 border-blue-500"
          : "bg-white border-gray-200"
      } ${alert.is_dismissed ? "opacity-60" : ""}`}
      style={{ borderLeftColor: riskColor }}
    >
      {/* Header */}
      <div
        className="p-4 cursor-pointer hover:bg-gray-50 transition"
        onClick={handleCardClick}
      >
        <div className="flex items-start justify-between">
          <div className="flex gap-3 flex-1">
            <div className="text-2xl">{typeIcon}</div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-gray-900 text-lg">
                  {alert.category}
                </h3>
                <span
                  className="px-2 py-1 rounded text-xs font-semibold text-white"
                  style={{ backgroundColor: riskColor }}
                >
                  {alert.risk_level.toUpperCase()}
                </span>
                {!alert.is_read && (
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                )}
              </div>
              <p className="text-gray-700 text-sm font-medium">
                {alert.risk_description}
              </p>
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {alert.predicted_timeframe}
                </span>
                <span className="flex items-center gap-1">
                  <Lightbulb className="w-3 h-3" />
                  Confidence: {Math.round(alert.confidence_score * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(alert.id);
              }}
              className="p-2 hover:bg-gray-200 rounded transition text-gray-600"
              title="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCardClick();
              }}
              className="p-2 hover:bg-gray-200 rounded transition text-gray-600"
            >
              {isExpanded ? "−" : "+"}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded content */}
      {isExpanded && !alert.is_dismissed && (
        <div className="border-t border-gray-200 p-4 bg-gray-50">
          {/* Recommended actions */}
          <div className="mb-4">
            <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-blue-600" />
              Recommended Actions
            </h4>
            <ul className="space-y-2">
              {alert.recommended_actions.map((action, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-sm text-gray-700"
                >
                  <span className="text-blue-600 font-bold">•</span>
                  {action}
                </li>
              ))}
            </ul>
          </div>

          {/* Alert type info */}
          <div className="mb-4 p-3 bg-white rounded border border-gray-200 text-xs text-gray-600">
            <p>
              <strong>Alert Type:</strong> {alert.alert_type.replace(/_/g, " ")}
            </p>
            <p>
              <strong>Identified:</strong>{" "}
              {new Date(alert.created_at).toLocaleDateString()}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => onBookContractor(alert.category, alert.id)}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
            >
              Book Contractor
            </button>
            <button
              onClick={() => onDismiss(alert.id)}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-100 transition"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper functions
function getRiskLevelColor(riskLevel: string): string {
  switch (riskLevel) {
    case "critical":
      return "#dc2626";
    case "high":
      return "#ea580c";
    case "medium":
      return "#eab308";
    case "low":
      return "#22c55e";
    default:
      return "#6b7280";
  }
}

function getRiskIcon(riskLevel: string): string {
  switch (riskLevel) {
    case "critical":
      return "🚨";
    case "high":
      return "⚠️";
    case "medium":
      return "⚡";
    case "low":
      return "ℹ️";
    default:
      return "📢";
  }
}

function getAlertTypeIcon(alertType: string): string {
  switch (alertType) {
    case "seasonal":
      return "🌤️";
    case "preventive":
      return "🔧";
    case "pattern_detected":
      return "📊";
    case "history_based":
      return "📜";
    default:
      return "📌";
  }
}

export default PredictiveAlerts;
