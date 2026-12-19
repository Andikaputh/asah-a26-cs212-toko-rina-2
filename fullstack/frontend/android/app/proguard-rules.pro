# F.OS 26 ProGuard / R8 Release Obfuscation Rules
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Pertahankan semua WebView @JavascriptInterface (AndroidPrint, AndroidLicense, dll.)
-keepclassmembers class com.tokorina.pos.** {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Pertahankan Capacitor Bridge & Plugin agar WebView tidak crash saat Release
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class org.json.** { *; }
-dontwarn com.getcapacitor.**
-dontwarn org.apache.cordova.**
