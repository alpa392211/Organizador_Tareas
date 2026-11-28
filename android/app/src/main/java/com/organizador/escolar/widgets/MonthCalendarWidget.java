package com.organizador.escolar.widgets;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.content.ContextCompat;

import com.organizador.escolar.MainActivity;
import com.organizador.escolar.R;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.Locale;

/**
 * Widget 4: Calendario Mensual Completo con Materias (MonthCalendarWidget)
 * - Cuadrícula completa de 6 semanas x 7 días (Lunes a Domingo).
 * - Muestra en cada día lectivo las materias inscritas (píldoras redondeadas con color real) + entregas.
 * - Botones táctiles interactivos en el propio widget: mes anterior (‹), Hoy, mes siguiente (›), + Tarea y toque por día.
 */
public class MonthCalendarWidget extends AppWidgetProvider {

    public static final String ACTION_MONTH_PREV  = "com.organizador.escolar.ACTION_MONTH_PREV";
    public static final String ACTION_MONTH_NEXT  = "com.organizador.escolar.ACTION_MONTH_NEXT";
    public static final String ACTION_MONTH_TODAY = "com.organizador.escolar.ACTION_MONTH_TODAY";

    private static final String PREFS_MONTH_NAV = "org_escolar_month_widget_nav";
    private static final String KEY_OFFSET_PREFIX = "month_offset_";

    private static final String[] MONTHS_ES = {
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    };

    private static final String[] JS_DAY_IDS = { "dom", "lun", "mar", "mie", "jue", "vie", "sab" };

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (context == null || intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        if (ACTION_MONTH_PREV.equals(action) || ACTION_MONTH_NEXT.equals(action) || ACTION_MONTH_TODAY.equals(action)) {
            int widgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
            SharedPreferences prefs = context.getSharedPreferences(PREFS_MONTH_NAV, Context.MODE_PRIVATE);
            AppWidgetManager mgr = AppWidgetManager.getInstance(context);
            int[] ids = (widgetId != AppWidgetManager.INVALID_APPWIDGET_ID)
                    ? new int[]{ widgetId }
                    : mgr.getAppWidgetIds(new ComponentName(context, MonthCalendarWidget.class));
            if (ids == null || ids.length == 0) return;

            for (int id : ids) {
                int currentOffset = prefs.getInt(KEY_OFFSET_PREFIX + id, 0);
                int nextOffset = currentOffset;
                if (ACTION_MONTH_PREV.equals(action)) nextOffset = Math.max(-24, currentOffset - 1);
                else if (ACTION_MONTH_NEXT.equals(action)) nextOffset = Math.min(24, currentOffset + 1);
                else if (ACTION_MONTH_TODAY.equals(action)) nextOffset = 0;
                prefs.edit().putInt(KEY_OFFSET_PREFIX + id, nextOffset).apply();
            }
            updateWidgets(context, mgr, ids);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    @Override
    public void onDeleted(Context context, int[] appWidgetIds) {
        if (context == null || appWidgetIds == null) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_MONTH_NAV, Context.MODE_PRIVATE);
        SharedPreferences.Editor ed = prefs.edit();
        for (int id : appWidgetIds) {
            ed.remove(KEY_OFFSET_PREFIX + id);
        }
        ed.apply();
    }

    private static PendingIntent buildActivityLink(Context context, ComponentName comp, int reqCode, String uriStr) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(uriStr));
        intent.setComponent(comp);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(
                context, reqCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent buildNavBroadcast(Context context, String action, int widgetId, int reqCode) {
        Intent intent = new Intent(context, MonthCalendarWidget.class);
        intent.setAction(action);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        return PendingIntent.getBroadcast(
                context, reqCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static boolean isDateInCycle(String isoDate, String startDate, String endDate) {
        if (startDate == null || startDate.isEmpty() || endDate == null || endDate.isEmpty()) return true;
        return isoDate.compareTo(startDate) >= 0 && isoDate.compareTo(endDate) <= 0;
    }

    private static int resId(Context context, String name) {
        return context.getResources().getIdentifier(name, "id", context.getPackageName());
    }

    public static void updateWidgets(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (context == null || appWidgetManager == null || appWidgetIds == null) return;

        JSONObject payload = WidgetDataSync.getParsedPayload(context);
        JSONObject subjectsByDay = payload != null ? payload.optJSONObject("subjectsByDay") : null;
        JSONObject activityDays = payload != null ? payload.optJSONObject("activityDays") : null;
        JSONObject cycle = payload != null ? payload.optJSONObject("cycle") : null;
        String cycleStart = cycle != null ? cycle.optString("startDate", "") : "";
        String cycleEnd = cycle != null ? cycle.optString("endDate", "") : "";

        String todaySummary = "Toca cualquier día para abrir tu calendario escolar";
        if (payload != null) {
            JSONObject wk = payload.optJSONObject("weekCalendar");
            if (wk != null) {
                String sum = wk.optString("todaySubjectsSummary", "");
                if (!sum.isEmpty()) todaySummary = sum;
            }
        }

        int colorWhite = ContextCompat.getColor(context, R.color.widget_text_white);
        int colorPrimary = ContextCompat.getColor(context, R.color.widget_text_primary);
        int colorSecondary = ContextCompat.getColor(context, R.color.widget_text_secondary);
        int colorMuted = ContextCompat.getColor(context, R.color.widget_text_muted);
        int colorDotTask = ContextCompat.getColor(context, R.color.dot_task);
        int colorAccent = ContextCompat.getColor(context, R.color.dot_class);

        Calendar todayCal = Calendar.getInstance();
        int todayY = todayCal.get(Calendar.YEAR);
        int todayM = todayCal.get(Calendar.MONTH);
        int todayD = todayCal.get(Calendar.DAY_OF_MONTH);

        SharedPreferences navPrefs = context.getSharedPreferences(PREFS_MONTH_NAV, Context.MODE_PRIVATE);
        ComponentName mainComp = new ComponentName(context, MainActivity.class);

        for (int appWidgetId : appWidgetIds) {
            try {
                RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_month_calendar);

                int offset = navPrefs.getInt(KEY_OFFSET_PREFIX + appWidgetId, 0);
                Calendar monthCal = Calendar.getInstance();
                monthCal.set(Calendar.DAY_OF_MONTH, 1);
                monthCal.add(Calendar.MONTH, offset);

                int viewYear = monthCal.get(Calendar.YEAR);
                int viewMonth = monthCal.get(Calendar.MONTH);
                String monthTitle = MONTHS_ES[viewMonth] + " " + viewYear;

                views.setTextViewText(R.id.widget_month_title, monthTitle);
                views.setTextViewText(R.id.widget_month_summary, todaySummary);

                // Navegación táctil directa dentro del widget
                int baseReq = 4000 + (Math.abs(appWidgetId) % 200) * 60;
                views.setOnClickPendingIntent(R.id.widget_month_btn_prev,
                        buildNavBroadcast(context, ACTION_MONTH_PREV, appWidgetId, baseReq + 1));
                views.setOnClickPendingIntent(R.id.widget_month_btn_today,
                        buildNavBroadcast(context, ACTION_MONTH_TODAY, appWidgetId, baseReq + 2));
                views.setOnClickPendingIntent(R.id.widget_month_btn_next,
                        buildNavBroadcast(context, ACTION_MONTH_NEXT, appWidgetId, baseReq + 3));
                views.setOnClickPendingIntent(R.id.widget_month_title,
                        buildActivityLink(context, mainComp, baseReq + 4, "organizador://app?action=calendar_view"));
                views.setOnClickPendingIntent(R.id.widget_month_btn_add,
                        buildActivityLink(context, mainComp, baseReq + 5, "organizador://app?action=new_task"));
                views.setOnClickPendingIntent(R.id.widget_month_summary_strip,
                        buildActivityLink(context, mainComp, baseReq + 6, "organizador://app?action=subjects"));

                // Calcular primer lunes visible en la cuadrícula de 42 celdas (6 filas x 7 columnas)
                int firstDow = monthCal.get(Calendar.DAY_OF_WEEK); // Sun=1, Mon=2..Sat=7
                int leadDays = (firstDow == Calendar.SUNDAY) ? 6 : (firstDow - Calendar.MONDAY);
                Calendar cursor = (Calendar) monthCal.clone();
                cursor.add(Calendar.DAY_OF_MONTH, -leadDays);

                for (int i = 0; i < 42; i++) {
                    int cellId = resId(context, "m_cell_" + i);
                    int numId = resId(context, "m_num_" + i);
                    int s1WrapId = resId(context, "m_s1_wrap_" + i);
                    int s1BgId = resId(context, "m_s1_bg_" + i);
                    int s1TxtId = resId(context, "m_s1_txt_" + i);
                    int s2WrapId = resId(context, "m_s2_wrap_" + i);
                    int s2BgId = resId(context, "m_s2_bg_" + i);
                    int s2TxtId = resId(context, "m_s2_txt_" + i);
                    int metaId = resId(context, "m_meta_" + i);

                    if (cellId == 0 || numId == 0) {
                        cursor.add(Calendar.DAY_OF_MONTH, 1);
                        continue;
                    }

                    int cY = cursor.get(Calendar.YEAR);
                    int cM = cursor.get(Calendar.MONTH);
                    int cD = cursor.get(Calendar.DAY_OF_MONTH);
                    boolean inMonth = (cY == viewYear && cM == viewMonth);
                    boolean isToday = (cY == todayY && cM == todayM && cD == todayD);

                    String isoDate = String.format(Locale.US, "%04d-%02d-%02d", cY, cM + 1, cD);
                    String dayId = JS_DAY_IDS[cursor.get(Calendar.DAY_OF_WEEK) - 1];
                    boolean inCycle = isDateInCycle(isoDate, cycleStart, cycleEnd);

                    views.setTextViewText(numId, String.valueOf(cD));

                    if (isToday) {
                        views.setInt(cellId, "setBackgroundResource", R.drawable.widget_month_cell_today);
                        views.setTextColor(numId, colorWhite);
                    } else if (inMonth) {
                        views.setInt(cellId, "setBackgroundResource", R.drawable.widget_month_cell);
                        views.setTextColor(numId, colorPrimary);
                    } else {
                        views.setInt(cellId, "setBackgroundResource", R.drawable.widget_month_cell_out);
                        views.setTextColor(numId, colorMuted);
                    }

                    JSONArray daySubs = (inMonth && inCycle && subjectsByDay != null)
                            ? subjectsByDay.optJSONArray(dayId)
                            : null;
                    int subCount = daySubs != null ? daySubs.length() : 0;

                    // Materia 1
                    if (subCount >= 1 && s1WrapId != 0) {
                        JSONObject s1 = daySubs.optJSONObject(0);
                        String lbl = s1 != null ? s1.optString("shortName", s1.optString("name", "Mat")) : "Mat";
                        if (lbl.length() > 4) lbl = lbl.substring(0, 4);
                        int col = colorAccent;
                        try { col = Color.parseColor(s1 != null ? s1.optString("color", "#4F46E5") : "#4F46E5"); } catch (Exception ignored) {}
                        views.setViewVisibility(s1WrapId, View.VISIBLE);
                        views.setInt(s1BgId, "setColorFilter", col);
                        views.setTextViewText(s1TxtId, lbl);
                        views.setTextColor(s1TxtId, colorWhite);
                    } else if (s1WrapId != 0) {
                        views.setViewVisibility(s1WrapId, View.GONE);
                    }

                    // Materia 2
                    if (subCount >= 2 && s2WrapId != 0) {
                        JSONObject s2 = daySubs.optJSONObject(1);
                        String lbl = s2 != null ? s2.optString("shortName", s2.optString("name", "Mat")) : "Mat";
                        if (lbl.length() > 4) lbl = lbl.substring(0, 4);
                        int col = colorAccent;
                        try { col = Color.parseColor(s2 != null ? s2.optString("color", "#4F46E5") : "#4F46E5"); } catch (Exception ignored) {}
                        views.setViewVisibility(s2WrapId, View.VISIBLE);
                        views.setInt(s2BgId, "setColorFilter", col);
                        views.setTextViewText(s2TxtId, lbl);
                        views.setTextColor(s2TxtId, colorWhite);
                    } else if (s2WrapId != 0) {
                        views.setViewVisibility(s2WrapId, View.GONE);
                    }

                    // Meta: +N materias extra y/o indicador de tarea
                    boolean hasTasks = false;
                    if (inMonth && activityDays != null) {
                        JSONObject act = activityDays.optJSONObject(isoDate);
                        if (act != null && act.optInt("tasks", 0) > 0) {
                            hasTasks = true;
                        }
                    }

                    if (metaId != 0) {
                        StringBuilder meta = new StringBuilder();
                        if (subCount > 2) meta.append("+").append(subCount - 2);
                        if (hasTasks) {
                            if (meta.length() > 0) meta.append(" ");
                            meta.append("●");
                        }
                        if (meta.length() > 0) {
                            views.setViewVisibility(metaId, View.VISIBLE);
                            views.setTextViewText(metaId, meta.toString());
                            views.setTextColor(metaId, isToday ? colorWhite : (hasTasks ? colorDotTask : colorSecondary));
                        } else {
                            views.setViewVisibility(metaId, View.GONE);
                        }
                    }

                    // Toque en cualquier día del mes abre el calendario en esa fecha exacta
                    views.setOnClickPendingIntent(
                            cellId,
                            buildActivityLink(context, mainComp, baseReq + 10 + i,
                                    "organizador://app?action=calendar_date&date=" + Uri.encode(isoDate))
                    );

                    cursor.add(Calendar.DAY_OF_MONTH, 1);
                }

                appWidgetManager.updateAppWidget(appWidgetId, views);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
    }
}
