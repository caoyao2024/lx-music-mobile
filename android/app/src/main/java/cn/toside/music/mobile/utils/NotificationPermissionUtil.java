package cn.toside.music.mobile.utils;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import androidx.core.app.NotificationManagerCompat;

import java.util.List;

public class NotificationPermissionUtil {

  /** 检查通知权限是否开启 */
  public static boolean isNotificationsEnabled(Context context) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      // Android 8.0 及以上
      NotificationManager manager =
        (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
      if (manager == null) return false;

      if (!manager.areNotificationsEnabled()) {
        return false;
      }

      // 检查每个通知通道
      try {
        List<NotificationChannel> channels = manager.getNotificationChannels();
        if (channels != null) {
          for (NotificationChannel channel : channels) {
            if (channel.getImportance() == NotificationManager.IMPORTANCE_NONE) {
              return false;
            }
          }
        }
      } catch (Exception e) {
        Log.w("NotificationUtil", "Error reading notification channels", e);
      }

      return true;
    } else {
      // Android 5.1 - 7.1
      return NotificationManagerCompat.from(context).areNotificationsEnabled();
    }
  }

  /** 安全地打开通知设置页（兼容比亚迪 com.byd.carsettings） */
  public static boolean openNotificationPermissionActivity(Context context) {
    return BydSettingsUtil.openNotificationSettings(context);
  }
}
