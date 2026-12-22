package cn.toside.music.mobile.utils;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import java.util.List;

/**
 * 比亚迪车机设置页跳转兼容工具：
 * 针对裁剪了原生 com.android.settings 的比亚迪 DiLink（如 Di150VCP Android 14），
 * 避开 UnsupportActivity，优先直达 com.byd.carsettings 对应的公开权限页面。
 */
public final class BydSettingsUtil {
  private static final String TAG = "BydSettingsUtil";
  private static final String PKG_BYD_SETTINGS = "com.byd.carsettings";
  private static final String CLS_DRAW_OVERLAY = "com.byd.systemsettings.permission.view.DrawOverlayDetailsActivity";
  private static final String CLS_NOTIFICATION = "com.byd.systemsettings.notification.NotificationActivity";
  private static final String CLS_APP_DETAIL = "com.byd.systemsettings.applications2.view.ApplicationDetailActivity";
  private static final String CLS_PERMISSION = "com.byd.systemsettings.permission.view.PermissionActivity";
  private static final String CLS_MANAGE_STORAGE = "com.byd.systemsettings.permission.view.ManageExternalStorageActivity";

  private BydSettingsUtil() {}

  public static boolean isBydCarSettingsPresent(Context context) {
    try {
      context.getPackageManager().getPackageInfo(PKG_BYD_SETTINGS, 0);
      return true;
    } catch (Throwable ignored) {
      return false;
    }
  }

  private static boolean resolvesToSupportedActivity(Context context, Intent intent) {
    try {
      PackageManager pm = context.getPackageManager();
      List<ResolveInfo> infos = pm.queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY);
      if (infos == null || infos.isEmpty()) return false;
      for (ResolveInfo info : infos) {
        if (info.activityInfo != null && info.activityInfo.name != null) {
          String name = info.activityInfo.name;
          if (!name.contains("UnsupportActivity") && !name.contains("Stubs$")) {
            return true;
          }
        }
      }
      return false;
    } catch (Throwable ignored) {
      return false;
    }
  }

  private static boolean tryStart(Context context, Intent intent) {
    try {
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      if (!resolvesToSupportedActivity(context, intent)) return false;
      context.startActivity(intent);
      return true;
    } catch (Throwable e) {
      Log.w(TAG, "tryStart failed: " + e.getMessage());
      return false;
    }
  }

  private static boolean tryStartBydActivity(Context context, String className, boolean withPackageUri) {
    String pkg = context.getPackageName();
    Intent intent = new Intent();
    intent.setComponent(new ComponentName(PKG_BYD_SETTINGS, className));
    if (withPackageUri) {
      intent.setData(Uri.parse("package:" + pkg));
    }
    intent.putExtra("packageName", pkg);
    intent.putExtra("package", pkg);
    intent.putExtra("android.provider.extra.APP_PACKAGE", pkg);
    intent.putExtra("app_package", pkg);
    intent.putExtra("app_uid", context.getApplicationInfo().uid);
    return tryStart(context, intent);
  }

  /** 跳转悬浮窗权限设置页 */
  public static boolean openOverlayPermission(Context context) {
    String pkg = context.getPackageName();
    if (isBydCarSettingsPresent(context)) {
      if (tryStartBydActivity(context, CLS_DRAW_OVERLAY, true)) return true;
      if (tryStartBydActivity(context, CLS_DRAW_OVERLAY, false)) return true;
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      Intent std = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + pkg));
      if (tryStart(context, std)) return true;
    }
    if (isBydCarSettingsPresent(context)) {
      if (tryStartBydActivity(context, CLS_PERMISSION, true)) return true;
      if (tryStartBydActivity(context, CLS_APP_DETAIL, true)) return true;
    }
    return openAppDetails(context);
  }

  /** 跳转通知权限设置页 */
  public static boolean openNotificationSettings(Context context) {
    String pkg = context.getPackageName();
    Intent std = new Intent();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      std.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
      std.putExtra("android.provider.extra.APP_PACKAGE", pkg);
    } else {
      std.setAction("android.settings.APP_NOTIFICATION_SETTINGS");
      std.putExtra("app_package", pkg);
      std.putExtra("app_uid", context.getApplicationInfo().uid);
    }
    if (tryStart(context, std)) return true;

    if (isBydCarSettingsPresent(context)) {
      if (tryStartBydActivity(context, CLS_NOTIFICATION, true)) return true;
      if (tryStartBydActivity(context, CLS_NOTIFICATION, false)) return true;
      if (tryStartBydActivity(context, CLS_APP_DETAIL, true)) return true;
    }
    return openAppDetails(context);
  }

  /** 跳转电池优化 / 后台保活设置页 */
  public static boolean openBatteryOptimizationSettings(Context context) {
    String pkg = context.getPackageName();
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      Intent std = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
      std.setData(Uri.parse("package:" + pkg));
      if (tryStart(context, std)) return true;
    }
    if (isBydCarSettingsPresent(context)) {
      if (tryStartBydActivity(context, CLS_APP_DETAIL, true)) return true;
      if (tryStartBydActivity(context, CLS_APP_DETAIL, false)) return true;
    }
    return openAppDetails(context);
  }

  /** 跳转存储管理权限设置页 */
  public static boolean openStorageSettings(Context context) {
    if (isBydCarSettingsPresent(context)) {
      if (tryStartBydActivity(context, CLS_MANAGE_STORAGE, true)) return true;
      if (tryStartBydActivity(context, CLS_MANAGE_STORAGE, false)) return true;
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      Intent std = new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + context.getPackageName()));
      if (tryStart(context, std)) return true;
    }
    return openAppDetails(context);
  }

  /** 跳转应用详情页 */
  public static boolean openAppDetails(Context context) {
    String pkg = context.getPackageName();
    if (isBydCarSettingsPresent(context)) {
      if (tryStartBydActivity(context, CLS_APP_DETAIL, true)) return true;
      if (tryStartBydActivity(context, CLS_APP_DETAIL, false)) return true;
    }
    Intent std = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
    return tryStart(context, std);
  }
}
