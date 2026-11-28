package com.organizador.escolar.widgets;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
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
 * Widget 2: Horario Semanal y Calendario (WeekCalendarWidget)
 * - Diseño redondeado con píldoras de color por materia (hasta 4 visibles por día + contador "+N").
 * - Táctil por día: tocar cualquier columna abre el calendario directamente en esa fecha.
 * - Botones táctiles dedicados: Ver Mes, Materias (+ badge) y barra de resumen.
 */
public class WeekCalendarWidget extends AppWidgetProvider {

    private static final String[] MONTHS_ES = {
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    };

    private static final String[] WEEKDAYS_SHORT = {
        "Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"
    };

    private static final String[] DAY_LETTERS = { "L", "M", "M", "J", "V", "S", "D" };

    private static final int[] DAY_COL_IDS = {
        R.id.day_col_0, R.id.day_col_1, R.id.day_col_2, R.id.day_col_3,
        R.id.day_col_4, R.id.day_col_5, R.id.day_col_6
    };

    private static final int[] DAY_NAME_IDS = {
        R.id.day_name_0, R.id.day_name_1, R.id.day_name_2, R.id.day_name_3,
        R.id.day_name_4, R.id.day_name_5, R.id.day_name_6
    };

    private static final int[] DAY_NUM_IDS = {
        R.id.day_num_0, R.id.day_num_1, R.id.day_num_2, R.id.day_num_3,
        R.id.day_num_4, R.id.day_num_5, R.id.day_num_6
    };

    private static final int[][] DAY_SUB_WRAP_IDS = {
        { R.id.day_sub_wrap_0_0, R.id.day_sub_wrap_0_1, R.id.day_sub_wrap_0_2, R.id.day_sub_wrap_0_3 },
        { R.id.day_sub_wrap_1_0, R.id.day_sub_wrap_1_1, R.id.day_sub_wrap_1_2, R.id.day_sub_wrap_1_3 },
        { R.id.day_sub_wrap_2_0, R.id.day_sub_wrap_2_1, R.id.day_sub_wrap_2_2, R.id.day_sub_wrap_2_3 },
        { R.id.day_sub_wrap_3_0, R.id.day_sub_wrap_3_1, R.id.day_sub_wrap_3_2, R.id.day_sub_wrap_3_3 },
        { R.id.day_sub_wrap_4_0, R.id.day_sub_wrap_4_1, R.id.day_sub_wrap_4_2, R.id.day_sub_wrap_4_3 },
        { R.id.day_sub_wrap_5_0, R.id.day_sub_wrap_5_1, R.id.day_sub_wrap_5_2, R.id.day_sub_wrap_5_3 },
        { R.id.day_sub_wrap_6_0, R.id.day_sub_wrap_6_1, R.id.day_sub_wrap_6_2, R.id.day_sub_wrap_6_3 }
    };

    private static final int[][] DAY_SUB_BG_IDS = {
        { R.id.day_sub_bg_0_0, R.id.day_sub_bg_0_1, R.id.day_sub_bg_0_2, R.id.day_sub_bg_0_3 },
        { R.id.day_sub_bg_1_0, R.id.day_sub_bg_1_1, R.id.day_sub_bg_1_2, R.id.day_sub_bg_1_3 },
        { R.id.day_sub_bg_2_0, R.id.day_sub_bg_2_1, R.id.day_sub_bg_2_2, R.id.day_sub_bg_2_3 },
        { R.id.day_sub_bg_3_0, R.id.day_sub_bg_3_1, R.id.day_sub_bg_3_2, R.id.day_sub_bg_3_3 },
        { R.id.day_sub_bg_4_0, R.id.day_sub_bg_4_1, R.id.day_sub_bg_4_2, R.id.day_sub_bg_4_3 },
        { R.id.day_sub_bg_5_0, R.id.day_sub_bg_5_1, R.id.day_sub_bg_5_2, R.id.day_sub_bg_5_3 },
        { R.id.day_sub_bg_6_0, R.id.day_sub_bg_6_1, R.id.day_sub_bg_6_2, R.id.day_sub_bg_6_3 }
    };

    private static final int[][] DAY_SUB_TXT_IDS = {
        { R.id.day_sub_0_0, R.id.day_sub_0_1, R.id.day_sub_0_2, R.id.day_sub_0_3 },
        { R.id.day_sub_1_0, R.id.day_sub_1_1, R.id.day_sub_1_2, R.id.day_sub_1_3 },
        { R.id.day_sub_2_0, R.id.day_sub_2_1, R.id.day_sub_2_2, R.id.day_sub_2_3 },
        { R.id.day_sub_3_0, R.id.day_sub_3_1, R.id.day_sub_3_2, R.id.day_sub_3_3 },
        { R.id.day_sub_4_0, R.id.day_sub_4_1, R.id.day_sub_4_2, R.id.day_sub_4_3 },
        { R.id.day_sub_5_0, R.id.day_sub_5_1, R.id.day_sub_5_2, R.id.day_sub_5_3 },
        { R.id.day_sub_6_0, R.id.day_sub_6_1, R.id.day_sub_6_2, R.id.day_sub_6_3 }
    };

    private static final int[] DAY_EMPTY_IDS = {
        R.id.day_empty_0, R.id.day_empty_1, R.id.day_empty_2, R.id.day_empty_3,
        R.id.day_empty_4, R.id.day_empty_5, R.id.day_empty_6
    };

    private static final int[] DAY_MORE_IDS = {
        R.id.day_more_0, R.id.day_more_1, R.id.day_more_2, R.id.day_more_3,
        R.id.day_more_4, R.id.day_more_5, R.id.day_more_6
    };

    private static final int[] DAY_DOTS_IDS = {
        R.id.day_dots_0, R.id.day_dots_1, R.id.day_dots_2, R.id.day_dots_3,
        R.id.day_dots_4, R.id.day_dots_5, R.id.day_dots_6
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    private static PendingIntent buildDeepLink(Context context, ComponentName comp, int reqCode, String uriStr) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(uriStr));
        intent.setComponent(comp);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(
                context, reqCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static void updateWidgets(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        if (context == null || appWidgetManager == null || appWidgetIds == null) return;

        JSONObject payload = WidgetDataSync.getParsedPayload(context);

        Calendar calNow = Calendar.getInstance();
        String defaultMonth = MONTHS_ES[calNow.get(Calendar.MONTH)] + " " + calNow.get(Calendar.YEAR);
        String todayHeader = "Hoy: " + WEEKDAYS_SHORT[calNow.get(Calendar.DAY_OF_WEEK) - 1]
                + " " + calNow.get(Calendar.DAY_OF_MONTH);

        String monthTitle = defaultMonth;
        String instName = "Organizador";
        String summaryText = "Agrega tus materias con días para ver tu horario aquí";
        int pendingTotal = 0;
        JSONArray weekDays = null;

        if (payload != null) {
            JSONObject instObj = payload.optJSONObject("institution");
            if (instObj != null) {
                instName = instObj.optString("name", "Organizador");
            }

            JSONObject calObj = payload.optJSONObject("weekCalendar");
            if (calObj != null) {
                monthTitle = calObj.optString("monthTitle", defaultMonth);
                weekDays = calObj.optJSONArray("weekDays");
                String todaySub = calObj.optString("todaySubjectsSummary", "");
                if (!todaySub.isEmpty()) {
                    summaryText = todaySub;
                }
            }

            JSONObject quickTask = payload.optJSONObject("quickTask");
            if (quickTask != null) {
                pendingTotal = quickTask.has("pendingTotal")
                        ? quickTask.optInt("pendingTotal", 0)
                        : quickTask.optInt("pendingTodayCount", 0);
            }

            JSONArray deadlines = payload.optJSONArray("deadlines");
            if (deadlines != null && deadlines.length() > 0 && summaryText.startsWith("Agrega")) {
                JSONObject first = deadlines.optJSONObject(0);
                if (first != null) {
                    String tTitle = first.optString("title", "");
                    String tDate = first.optString("dueDate", "");
                    if (!tTitle.isEmpty()) {
                        summaryText = "Próxima entrega: " + tTitle + (tDate.isEmpty() ? "" : " (" + tDate + ")");
                    }
                }
            }
        }

        String subtitle = todayHeader + " · "
                + (pendingTotal == 0 ? "Sin pendientes"
                : (pendingTotal == 1 ? "1 pendiente" : pendingTotal + " pendientes"));

        int colorWhite = ContextCompat.getColor(context, R.color.widget_text_white);
        int colorPrimary = ContextCompat.getColor(context, R.color.widget_text_primary);
        int colorSecondary = ContextCompat.getColor(context, R.color.widget_text_secondary);
        int colorMuted = ContextCompat.getColor(context, R.color.widget_text_muted);
        int colorDotTask = ContextCompat.getColor(context, R.color.dot_task);
        int colorDotReminder = ContextCompat.getColor(context, R.color.dot_reminder);
        int colorAccent = ContextCompat.getColor(context, R.color.dot_class);

        Calendar weekStart = (Calendar) calNow.clone();
        int dow = weekStart.get(Calendar.DAY_OF_WEEK);
        int offsetToMonday = (dow == Calendar.SUNDAY) ? -6 : (Calendar.MONDAY - dow);
        weekStart.add(Calendar.DAY_OF_MONTH, offsetToMonday);
        int todayYear = calNow.get(Calendar.YEAR);
        int todayDayOfYear = calNow.get(Calendar.DAY_OF_YEAR);

        ComponentName mainComp = new ComponentName(context, MainActivity.class);

        for (int appWidgetId : appWidgetIds) {
            try {
                RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_week_calendar);

                views.setTextViewText(R.id.widget_week_cal_month_title, monthTitle);
                views.setTextViewText(R.id.widget_week_cal_subtitle, subtitle);
                views.setTextViewText(R.id.widget_week_cal_inst_badge, instName);
                views.setTextViewText(R.id.widget_week_cal_summary, summaryText);

                for (int i = 0; i < 7; i++) {
                    Calendar cellCal = (Calendar) weekStart.clone();
                    cellCal.add(Calendar.DAY_OF_MONTH, i);
                    String isoDate = String.format(Locale.US, "%04d-%02d-%02d",
                            cellCal.get(Calendar.YEAR), cellCal.get(Calendar.MONTH) + 1, cellCal.get(Calendar.DAY_OF_MONTH));

                    String dayName = DAY_LETTERS[i];
                    int dayNum = cellCal.get(Calendar.DAY_OF_MONTH);
                    boolean isToday = (cellCal.get(Calendar.YEAR) == todayYear
                            && cellCal.get(Calendar.DAY_OF_YEAR) == todayDayOfYear);
                    boolean hasTasks = false;
                    boolean hasReminders = false;
                    JSONArray daySubjects = null;

                    if (weekDays != null && i < weekDays.length() && weekDays.optJSONObject(i) != null) {
                        JSONObject day = weekDays.optJSONObject(i);
                        String rawDayName = day.optString("dayName", DAY_LETTERS[i]);
                        dayName = rawDayName.isEmpty() ? DAY_LETTERS[i] : rawDayName.substring(0, 1);
                        dayNum = day.optInt("dayNumber", dayNum);
                        isoDate = day.optString("date", isoDate);
                        isToday = day.optBoolean("isToday", isToday);
                        hasTasks = day.optBoolean("hasTasks", false);
                        hasReminders = day.optBoolean("hasReminders", false);
                        daySubjects = day.optJSONArray("subjects");
                    }

                    int subjectCount = daySubjects != null ? daySubjects.length() : 0;
                    boolean hasAnyActivity = subjectCount > 0 || hasTasks || hasReminders;

                    views.setTextViewText(DAY_NAME_IDS[i], dayName);
                    views.setTextViewText(DAY_NUM_IDS[i], String.valueOf(dayNum));

                    if (isToday) {
                        views.setInt(DAY_COL_IDS[i], "setBackgroundResource", R.drawable.widget_day_cell_today);
                        views.setTextColor(DAY_NAME_IDS[i], colorWhite);
                        views.setTextColor(DAY_NUM_IDS[i], colorWhite);
                    } else if (hasAnyActivity) {
                        views.setInt(DAY_COL_IDS[i], "setBackgroundResource", R.drawable.widget_day_cell_active);
                        views.setTextColor(DAY_NAME_IDS[i], colorSecondary);
                        views.setTextColor(DAY_NUM_IDS[i], colorPrimary);
                    } else {
                        views.setInt(DAY_COL_IDS[i], "setBackgroundResource", R.drawable.widget_day_cell);
                        views.setTextColor(DAY_NAME_IDS[i], colorSecondary);
                        views.setTextColor(DAY_NUM_IDS[i], colorPrimary);
                    }

                    // Píldoras redondeadas de materias (hasta 4/día + "+N")
                    if (subjectCount == 0) {
                        views.setViewVisibility(DAY_EMPTY_IDS[i], View.VISIBLE);
                        views.setTextColor(DAY_EMPTY_IDS[i], isToday ? colorWhite : colorMuted);
                        for (int s = 0; s < 4; s++) {
                            views.setViewVisibility(DAY_SUB_WRAP_IDS[i][s], View.GONE);
                        }
                        views.setViewVisibility(DAY_MORE_IDS[i], View.GONE);
                    } else {
                        views.setViewVisibility(DAY_EMPTY_IDS[i], View.GONE);
                        int visibleSlots = Math.min(4, subjectCount);
                        for (int s = 0; s < 4; s++) {
                            if (s < visibleSlots) {
                                JSONObject subObj = daySubjects.optJSONObject(s);
                                String label = subObj != null
                                        ? subObj.optString("shortName", subObj.optString("name", "Mat"))
                                        : "Mat";
                                if (label.length() > 5) label = label.substring(0, 4) + ".";
                                String colorHex = subObj != null ? subObj.optString("color", "#4F46E5") : "#4F46E5";
                                int subColor = colorAccent;
                                try {
                                    subColor = Color.parseColor(colorHex);
                                } catch (Exception ignored) {}

                                views.setViewVisibility(DAY_SUB_WRAP_IDS[i][s], View.VISIBLE);
                                views.setTextViewText(DAY_SUB_TXT_IDS[i][s], label);
                                views.setInt(DAY_SUB_BG_IDS[i][s], "setColorFilter", subColor);
                                views.setTextColor(DAY_SUB_TXT_IDS[i][s], colorWhite);
                            } else {
                                views.setViewVisibility(DAY_SUB_WRAP_IDS[i][s], View.GONE);
                            }
                        }

                        if (subjectCount > 4) {
                            views.setViewVisibility(DAY_MORE_IDS[i], View.VISIBLE);
                            views.setTextViewText(DAY_MORE_IDS[i], "+" + (subjectCount - 4));
                            views.setTextColor(DAY_MORE_IDS[i], isToday ? colorWhite : colorSecondary);
                        } else {
                            views.setViewVisibility(DAY_MORE_IDS[i], View.GONE);
                        }
                    }

                    // Puntos de entrega / recordatorio
                    StringBuilder dots = new StringBuilder();
                    if (hasTasks) dots.append("●");
                    if (hasReminders) dots.append("●");
                    views.setTextViewText(DAY_DOTS_IDS[i], dots.length() > 0 ? dots.toString() : " ");
                    if (isToday) {
                        views.setTextColor(DAY_DOTS_IDS[i], colorWhite);
                    } else if (hasTasks) {
                        views.setTextColor(DAY_DOTS_IDS[i], colorDotTask);
                    } else if (hasReminders) {
                        views.setTextColor(DAY_DOTS_IDS[i], colorDotReminder);
                    }

                    // Acción táctil por día: abre el calendario directamente en esa fecha
                    views.setOnClickPendingIntent(
                            DAY_COL_IDS[i],
                            buildDeepLink(context, mainComp, 220 + i,
                                    "organizador://app?action=calendar_date&date=" + Uri.encode(isoDate))
                    );
                }

                views.setOnClickPendingIntent(R.id.widget_week_cal_btn_open,
                        buildDeepLink(context, mainComp, 201, "organizador://app?action=calendar_view"));
                views.setOnClickPendingIntent(R.id.widget_week_cal_inst_badge,
                        buildDeepLink(context, mainComp, 202, "organizador://app?action=subjects"));
                views.setOnClickPendingIntent(R.id.widget_week_cal_summary_strip,
                        buildDeepLink(context, mainComp, 203, "organizador://app?action=subjects"));
                views.setOnClickPendingIntent(R.id.widget_week_calendar_root,
                        buildDeepLink(context, mainComp, 204, "organizador://app?action=calendar_view"));

                appWidgetManager.updateAppWidget(appWidgetId, views);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
    }
}
