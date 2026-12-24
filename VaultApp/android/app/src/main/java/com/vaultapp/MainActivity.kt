package com.vaultapp

import android.content.pm.ApplicationInfo
import android.os.Bundle
import android.view.WindowManager
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /** react-native-screens cannot restore fragments from saved state, so discard it. */
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    // No screenshots, screen sharing or preview among recent apps, except while developing.
    if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE == 0) {
      window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "VaultApp"

  /**
   * Returns the instance of the [ReactActivityDelegate].
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)
}
