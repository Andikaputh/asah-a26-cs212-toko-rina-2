package com.tokorina.pos;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int REQ_CAMERA_PERMISSION = 1001;
    private static final int REQ_BLUETOOTH_PERMISSION = 1002;
    private static final int REQ_SAVE_FILE_PICKER = 2002;
    private static final String ACTION_USB_PERMISSION = "com.tokorina.pos.USB_PERMISSION";
    private static final java.util.UUID SPP_UUID = java.util.UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private android.webkit.WebView activePrintWebView;
    private String pendingUsbReceiptText;
    private boolean pendingUsbAutoCut = true;
    private String pendingUsbFallbackHtml;
    private String pendingUsbJobTitle;
    private android.content.BroadcastReceiver usbPermissionReceiver;
    private byte[] pendingSaveBytes;
    private String pendingSaveFilename;
    private android.net.ConnectivityManager.NetworkCallback offlineGuardCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Jalankan server SQLite + HTTP + WebSocket lokal di dalam APK sebelum WebView dimuat
        PosLocalServer.startIfNeeded(this);
        super.onCreate(savedInstanceState);

        // Minta izin kamera sejak awal agar QR Scanner di HP Pencatat langsung aktif tanpa terblokir
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.CAMERA}, REQ_CAMERA_PERMISSION);
            }
        }

        // Receiver izin USB Printer OTG: begitu user klik Izinkan, langsung cetak struk yang tertunda
        usbPermissionReceiver = new android.content.BroadcastReceiver() {
            @Override
            public void onReceive(android.content.Context context, android.content.Intent intent) {
                if (!ACTION_USB_PERMISSION.equals(intent.getAction())) return;
                boolean granted = intent.getBooleanExtra(android.hardware.usb.UsbManager.EXTRA_PERMISSION_GRANTED, false);
                if (granted && pendingUsbReceiptText != null) {
                    String txt = pendingUsbReceiptText;
                    boolean cut = pendingUsbAutoCut;
                    String fbHtml = pendingUsbFallbackHtml;
                    String fbTitle = pendingUsbJobTitle;
                    pendingUsbReceiptText = null;
                    sendEscPosToConnectedUsb(txt, cut, fbHtml, fbTitle);
                } else if (!granted && pendingUsbFallbackHtml != null) {
                    String fbHtml = pendingUsbFallbackHtml;
                    String fbTitle = pendingUsbJobTitle;
                    pendingUsbReceiptText = null;
                    pendingUsbFallbackHtml = null;
                    if (bridge != null && bridge.getWebView() != null) {
                        bridge.getWebView().post(() -> loadAndPrintHtml(fbHtml, fbTitle));
                    }
                }
            }
        };
        android.content.IntentFilter usbFilter = new android.content.IntentFilter(ACTION_USB_PERMISSION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(usbPermissionReceiver, usbFilter, android.content.Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(usbPermissionReceiver, usbFilter);
        }

        // Bridge PrintManager + Direct USB Thermal ESC/POS Printer (100% offline, tanpa dialog PDF jika printer USB terhubung)
        if (this.bridge != null && this.bridge.getWebView() != null) {
            android.webkit.WebSettings ws = this.bridge.getWebView().getSettings();
            if (ws != null) {
                ws.setTextZoom(100);
            }
            this.bridge.getWebView().addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface
                public void saveDatabaseWithPicker(final String fileName) {
                    try {
                        PosDatabaseHelper helper = new PosDatabaseHelper(MainActivity.this);
                        java.io.File dbFile = helper.getDatabaseFile();
                        if (dbFile == null || !dbFile.exists()) {
                            runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "Berkas database belum tersedia.", android.widget.Toast.LENGTH_SHORT).show());
                            return;
                        }
                        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                        try (java.io.FileInputStream fis = new java.io.FileInputStream(dbFile)) {
                            byte[] buf = new byte[8192];
                            int n;
                            while ((n = fis.read(buf)) > 0) bos.write(buf, 0, n);
                        }
                        launchSaveFilePicker(bos.toByteArray(), fileName, "application/octet-stream");
                    } catch (Exception e) {
                        runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "Gagal membaca DB: " + e.getMessage(), android.widget.Toast.LENGTH_LONG).show());
                    }
                }

                @android.webkit.JavascriptInterface
                public void saveFileWithPicker(final String fileName, final String mimeType, final String base64Data) {
                    try {
                        byte[] bytes = android.util.Base64.decode(base64Data != null ? base64Data : "", android.util.Base64.DEFAULT);
                        launchSaveFilePicker(bytes, fileName, mimeType);
                    } catch (Exception e) {
                        runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "Gagal memproses berkas: " + e.getMessage(), android.widget.Toast.LENGTH_LONG).show());
                    }
                }

                @android.webkit.JavascriptInterface
                public String getInternetGuardState() {
                    return detectInternetGuardReason();
                }

                @android.webkit.JavascriptInterface
                public void printHtml(final String html, final String jobTitle) {
                    runOnUiThread(() -> {
                        activePrintWebView = new android.webkit.WebView(MainActivity.this);
                        activePrintWebView.setWebViewClient(new android.webkit.WebViewClient() {
                            @Override
                            public void onPageFinished(android.webkit.WebView view, String url) {
                                android.print.PrintManager pm = (android.print.PrintManager) getSystemService(android.content.Context.PRINT_SERVICE);
                                if (pm != null) {
                                    String safeTitle = (jobTitle != null && !jobTitle.isEmpty()) ? jobTitle : "Laporan_iPOS5";
                                    android.print.PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeTitle);
                                    pm.print(safeTitle, adapter, new android.print.PrintAttributes.Builder().build());
                                }
                            }
                        });
                        activePrintWebView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                    });
                }

                @android.webkit.JavascriptInterface
                public String getPairedBluetoothPrinters() {
                    org.json.JSONArray arr = new org.json.JSONArray();
                    try {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                            if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                                ActivityCompat.requestPermissions(MainActivity.this, new String[]{Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN}, REQ_BLUETOOTH_PERMISSION);
                                return "[]";
                            }
                        }
                        android.bluetooth.BluetoothAdapter bt = android.bluetooth.BluetoothAdapter.getDefaultAdapter();
                        if (bt != null && bt.isEnabled()) {
                            java.util.Set<android.bluetooth.BluetoothDevice> bonded = bt.getBondedDevices();
                            if (bonded != null) {
                                for (android.bluetooth.BluetoothDevice d : bonded) {
                                    org.json.JSONObject o = new org.json.JSONObject();
                                    o.put("name", d.getName() != null ? d.getName() : "Perangkat Bluetooth");
                                    o.put("address", d.getAddress() != null ? d.getAddress() : "");
                                    arr.put(o);
                                }
                            }
                        }
                    } catch (Exception ignored) {}
                    return arr.toString();
                }

                @android.webkit.JavascriptInterface
                public String printEscPosReceipt(final String receiptText, final boolean autoCut, final String fallbackHtml, final String jobTitle) {
                    return printEscPosReceiptWithMode(receiptText, autoCut, fallbackHtml, jobTitle, "auto", "");
                }

                @android.webkit.JavascriptInterface
                public String printEscPosReceiptWithMode(final String receiptText, final boolean autoCut, final String fallbackHtml, final String jobTitle, final String connMode, final String btAddress) {
                    return printEscPosReceiptWithLogo(receiptText, autoCut, fallbackHtml, jobTitle, connMode, btAddress, "");
                }

                @android.webkit.JavascriptInterface
                public String printEscPosReceiptWithLogo(final String receiptText, final boolean autoCut, final String fallbackHtml, final String jobTitle, final String connMode, final String btAddress, final String logoBase64) {
                    String mode = (connMode != null && !connMode.isEmpty()) ? connMode.toLowerCase(java.util.Locale.US) : "auto";
                    if ("bluetooth".equals(mode)) {
                        String btRes = sendEscPosViaBluetooth(receiptText, autoCut, btAddress, logoBase64);
                        if ("PRINTED_BT".equals(btRes)) return btRes;
                    }
                    try {
                        android.hardware.usb.UsbManager usbManager = (android.hardware.usb.UsbManager) getSystemService(android.content.Context.USB_SERVICE);
                        if (usbManager != null) {
                            for (android.hardware.usb.UsbDevice device : usbManager.getDeviceList().values()) {
                                android.hardware.usb.UsbInterface targetIface = null;
                                android.hardware.usb.UsbEndpoint targetEp = null;
                                for (int i = 0; i < device.getInterfaceCount(); i++) {
                                    android.hardware.usb.UsbInterface iface = device.getInterface(i);
                                    if (iface.getInterfaceClass() == android.hardware.usb.UsbConstants.USB_CLASS_PRINTER || device.getDeviceClass() == android.hardware.usb.UsbConstants.USB_CLASS_PRINTER || device.getVendorId() == 0x04B8) {
                                        for (int e = 0; e < iface.getEndpointCount(); e++) {
                                            android.hardware.usb.UsbEndpoint ep = iface.getEndpoint(e);
                                            if (ep.getDirection() == android.hardware.usb.UsbConstants.USB_DIR_OUT && ep.getType() == android.hardware.usb.UsbConstants.USB_ENDPOINT_XFER_BULK) {
                                                targetIface = iface;
                                                targetEp = ep;
                                                break;
                                            }
                                        }
                                    }
                                    if (targetEp != null) break;
                                }
                                if (targetIface != null && targetEp != null) {
                                    if (!usbManager.hasPermission(device)) {
                                        pendingUsbReceiptText = receiptText;
                                        pendingUsbAutoCut = autoCut;
                                        pendingUsbFallbackHtml = fallbackHtml;
                                        pendingUsbJobTitle = jobTitle;
                                        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? android.app.PendingIntent.FLAG_MUTABLE : 0;
                                        android.app.PendingIntent pi = android.app.PendingIntent.getBroadcast(MainActivity.this, 0, new android.content.Intent(ACTION_USB_PERMISSION), flags);
                                        usbManager.requestPermission(device, pi);
                                        return "PERMISSION_REQUESTED";
                                    }
                                    android.hardware.usb.UsbDeviceConnection conn = usbManager.openDevice(device);
                                    if (conn != null && conn.claimInterface(targetIface, true)) {
                                        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                                        bos.write(new byte[]{0x1B, 0x40}); // ESC @ Init
                                        byte[] logoBytes = buildEscPosLogoBytes(logoBase64, 240);
                                        if (logoBytes.length > 0) bos.write(logoBytes);
                                        bos.write(receiptText.getBytes("UTF-8"));
                                        bos.write(new byte[]{0x0A, 0x0A, 0x0A, 0x0A});
                                        if (autoCut) {
                                            bos.write(new byte[]{0x1D, 0x56, 0x42, 0x00}); // GS V B 0 Partial cut
                                        }
                                        byte[] payload = bos.toByteArray();
                                        conn.bulkTransfer(targetEp, payload, payload.length, 4000);
                                        conn.releaseInterface(targetIface);
                                        conn.close();
                                        return "PRINTED_USB";
                                    }
                                }
                            }
                        }
                    } catch (Exception ignored) {}
                    if (!"usb".equals(mode)) {
                        String btRes = sendEscPosViaBluetooth(receiptText, autoCut, btAddress, logoBase64);
                        if ("PRINTED_BT".equals(btRes)) return btRes;
                    }
                    // Jika tidak ada printer USB/Bluetooth terhubung, fallback ke PrintManager
                    if (fallbackHtml != null && !fallbackHtml.isEmpty()) {
                        printHtml(fallbackHtml, jobTitle);
                    }
                    return "FALLBACK_PRINT";
                }
            }, "AndroidPrint");
        }
    }

    private void loadAndPrintHtml(final String html, final String jobTitle) {
        runOnUiThread(() -> {
            activePrintWebView = new android.webkit.WebView(MainActivity.this);
            activePrintWebView.setWebViewClient(new android.webkit.WebViewClient() {
                @Override
                public void onPageFinished(android.webkit.WebView view, String url) {
                    android.print.PrintManager pm = (android.print.PrintManager) getSystemService(android.content.Context.PRINT_SERVICE);
                    if (pm != null) {
                        String safeTitle = (jobTitle != null && !jobTitle.isEmpty()) ? jobTitle : "Laporan_iPOS5";
                        android.print.PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeTitle);
                        pm.print(safeTitle, adapter, new android.print.PrintAttributes.Builder().build());
                    }
                }
            });
            activePrintWebView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
        });
    }

    private String sendEscPosToConnectedUsb(final String receiptText, final boolean autoCut, final String fallbackHtml, final String jobTitle) {
        try {
            android.hardware.usb.UsbManager usbManager = (android.hardware.usb.UsbManager) getSystemService(android.content.Context.USB_SERVICE);
            if (usbManager != null) {
                for (android.hardware.usb.UsbDevice device : usbManager.getDeviceList().values()) {
                    android.hardware.usb.UsbInterface targetIface = null;
                    android.hardware.usb.UsbEndpoint targetEp = null;
                    for (int i = 0; i < device.getInterfaceCount(); i++) {
                        android.hardware.usb.UsbInterface iface = device.getInterface(i);
                        if (iface.getInterfaceClass() == android.hardware.usb.UsbConstants.USB_CLASS_PRINTER || device.getDeviceClass() == android.hardware.usb.UsbConstants.USB_CLASS_PRINTER || device.getVendorId() == 0x04B8) {
                            for (int e = 0; e < iface.getEndpointCount(); e++) {
                                android.hardware.usb.UsbEndpoint ep = iface.getEndpoint(e);
                                if (ep.getDirection() == android.hardware.usb.UsbConstants.USB_DIR_OUT && ep.getType() == android.hardware.usb.UsbConstants.USB_ENDPOINT_XFER_BULK) {
                                    targetIface = iface;
                                    targetEp = ep;
                                    break;
                                }
                            }
                        }
                        if (targetEp != null) break;
                    }
                    if (targetIface != null && targetEp != null && usbManager.hasPermission(device)) {
                        android.hardware.usb.UsbDeviceConnection conn = usbManager.openDevice(device);
                        if (conn != null && conn.claimInterface(targetIface, true)) {
                            java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                            bos.write(new byte[]{0x1B, 0x40});
                            bos.write(receiptText.getBytes("UTF-8"));
                            bos.write(new byte[]{0x0A, 0x0A, 0x0A, 0x0A});
                            if (autoCut) bos.write(new byte[]{0x1D, 0x56, 0x42, 0x00});
                            byte[] payload = bos.toByteArray();
                            conn.bulkTransfer(targetEp, payload, payload.length, 4000);
                            conn.releaseInterface(targetIface);
                            conn.close();
                            return "PRINTED_USB";
                        }
                    }
                }
            }
        } catch (Exception ignored) {}
        if (fallbackHtml != null && !fallbackHtml.isEmpty()) {
            loadAndPrintHtml(fallbackHtml, jobTitle);
        }
        return "FALLBACK_PRINT";
    }

    @android.annotation.SuppressLint("MissingPermission")
    private String sendEscPosViaBluetooth(final String receiptText, final boolean autoCut, final String targetAddress, final String logoBase64) {
        android.bluetooth.BluetoothSocket socket = null;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(MainActivity.this, new String[]{Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_SCAN}, REQ_BLUETOOTH_PERMISSION);
                    return "BT_PERMISSION_REQUESTED";
                }
            }
            android.bluetooth.BluetoothAdapter bt = android.bluetooth.BluetoothAdapter.getDefaultAdapter();
            if (bt == null || !bt.isEnabled()) return "BT_DISABLED";
            java.util.Set<android.bluetooth.BluetoothDevice> bonded = bt.getBondedDevices();
            if (bonded == null || bonded.isEmpty()) return "BT_NO_PAIRED";

            android.bluetooth.BluetoothDevice chosen = null;
            if (targetAddress != null && !targetAddress.trim().isEmpty()) {
                for (android.bluetooth.BluetoothDevice d : bonded) {
                    if (targetAddress.trim().equalsIgnoreCase(d.getAddress())) {
                        chosen = d;
                        break;
                    }
                }
            }
            if (chosen == null) {
                for (android.bluetooth.BluetoothDevice d : bonded) {
                    String nm = (d.getName() != null ? d.getName() : "").toLowerCase(java.util.Locale.US);
                    int majorCls = d.getBluetoothClass() != null ? d.getBluetoothClass().getMajorDeviceClass() : 0;
                    if (majorCls == android.bluetooth.BluetoothClass.Device.Major.IMAGING
                            || nm.contains("print") || nm.contains("pos") || nm.contains("rpp")
                            || nm.contains("mpt") || nm.contains("xp-") || nm.contains("xprinter")
                            || nm.contains("epson") || nm.contains("tm-") || nm.contains("58") || nm.contains("80")) {
                        chosen = d;
                        break;
                    }
                }
            }
            if (chosen == null) return "BT_NO_PRINTER";

            try { bt.cancelDiscovery(); } catch (Exception ignored) {}
            socket = chosen.createRfcommSocketToServiceRecord(SPP_UUID);
            socket.connect();
            java.io.OutputStream os = socket.getOutputStream();
            java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
            bos.write(new byte[]{0x1B, 0x40});
            byte[] logoBytes = buildEscPosLogoBytes(logoBase64, 240);
            if (logoBytes.length > 0) bos.write(logoBytes);
            bos.write(receiptText.getBytes("UTF-8"));
            bos.write(new byte[]{0x0A, 0x0A, 0x0A, 0x0A});
            if (autoCut) bos.write(new byte[]{0x1D, 0x56, 0x42, 0x00});
            os.write(bos.toByteArray());
            os.flush();
            try { Thread.sleep(250); } catch (InterruptedException ignored) {}
            return "PRINTED_BT";
        } catch (Exception ignored) {
            return "BT_FAILED";
        } finally {
            if (socket != null) {
                try { socket.close(); } catch (Exception ignored) {}
            }
        }
    }

    private byte[] buildEscPosLogoBytes(final String logoDataUrl, final int maxWidthPx) {
        if (logoDataUrl == null || logoDataUrl.trim().isEmpty()) return new byte[0];
        try {
            String b64 = logoDataUrl.trim();
            int commaIdx = b64.indexOf(',');
            if (commaIdx >= 0) b64 = b64.substring(commaIdx + 1);
            byte[] decoded = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
            android.graphics.Bitmap src = android.graphics.BitmapFactory.decodeByteArray(decoded, 0, decoded.length);
            if (src == null) return new byte[0];

            int w = src.getWidth();
            int h = src.getHeight();
            if (w <= 0 || h <= 0) return new byte[0];
            float scale = Math.min(1f, Math.min((float) maxWidthPx / w, 120f / h));
            int targetW = Math.max(8, ((int) Math.floor(w * scale) / 8) * 8);
            int targetH = Math.max(8, Math.round(h * ((float) targetW / w)));
            android.graphics.Bitmap bmp = android.graphics.Bitmap.createScaledBitmap(src, targetW, targetH, true);

            int widthBytes = targetW / 8;
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            out.write(new byte[]{0x1B, 0x61, 0x01}); // ESC a 1 (Center)
            out.write(new byte[]{
                0x1D, 0x76, 0x30, 0x00,
                (byte) (widthBytes & 0xFF), (byte) ((widthBytes >> 8) & 0xFF),
                (byte) (targetH & 0xFF), (byte) ((targetH >> 8) & 0xFF)
            });
            for (int y = 0; y < targetH; y++) {
                for (int xb = 0; xb < widthBytes; xb++) {
                    int b = 0;
                    for (int bit = 0; bit < 8; bit++) {
                        int px = bmp.getPixel(xb * 8 + bit, y);
                        int alpha = (px >> 24) & 0xFF;
                        int r = (px >> 16) & 0xFF;
                        int g = (px >> 8) & 0xFF;
                        int bl = px & 0xFF;
                        double lum = 0.299 * r + 0.587 * g + 0.114 * bl;
                        if (alpha > 128 && lum < 150) {
                            b |= (1 << (7 - bit));
                        }
                    }
                    out.write(b);
                }
            }
            out.write(0x0A);
            out.write(new byte[]{0x1B, 0x61, 0x00}); // ESC a 0 (Left)
            return out.toByteArray();
        } catch (Exception ignored) {
            return new byte[0];
        }
    }

    private void launchSaveFilePicker(final byte[] bytes, final String fileName, final String mimeType) {
        if (bytes == null || bytes.length == 0) {
            runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "Berkas kosong atau belum tersedia.", android.widget.Toast.LENGTH_SHORT).show());
            return;
        }
        pendingSaveBytes = bytes;
        pendingSaveFilename = (fileName != null && !fileName.isEmpty()) ? fileName : "export_pos.bin";
        runOnUiThread(() -> {
            try {
                android.content.Intent intent = new android.content.Intent(android.content.Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                intent.setType((mimeType != null && !mimeType.isEmpty()) ? mimeType : "application/octet-stream");
                intent.putExtra(android.content.Intent.EXTRA_TITLE, pendingSaveFilename);
                startActivityForResult(intent, REQ_SAVE_FILE_PICKER);
            } catch (Exception e) {
                android.widget.Toast.makeText(MainActivity.this, "Gagal membuka pemilih folder: " + e.getMessage(), android.widget.Toast.LENGTH_LONG).show();
            }
        });
    }

    private void registerSavePickerOnBridge(final android.webkit.WebView webView) {
        // Disiapkan untuk ekspansi jika dibutuhkan; metode utama terdaftar di AndroidPrint
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, android.content.Intent data) {
        if (requestCode == REQ_SAVE_FILE_PICKER) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingSaveBytes != null) {
                android.net.Uri uri = data.getData();
                try (java.io.OutputStream os = getContentResolver().openOutputStream(uri)) {
                    if (os != null) {
                        os.write(pendingSaveBytes);
                        os.flush();
                    }
                    final String savedName = pendingSaveFilename != null ? pendingSaveFilename : "berkas";
                    final String msg = "✅ Berhasil disimpan: " + savedName;
                    runOnUiThread(() -> {
                        android.widget.Toast.makeText(MainActivity.this, msg, android.widget.Toast.LENGTH_LONG).show();
                        if (getBridge() != null && getBridge().getWebView() != null) {
                            String safeJs = savedName.replace("'", "\\'");
                            getBridge().getWebView().evaluateJavascript("window.onNativeFileSaved && window.onNativeFileSaved(true, '" + safeJs + "')", null);
                        }
                    });
                } catch (Exception e) {
                    final String errMsg = e.getMessage() != null ? e.getMessage() : "Gagal menulis file";
                    runOnUiThread(() -> {
                        android.widget.Toast.makeText(MainActivity.this, "❌ Gagal simpan: " + errMsg, android.widget.Toast.LENGTH_LONG).show();
                        if (getBridge() != null && getBridge().getWebView() != null) {
                            getBridge().getWebView().evaluateJavascript("window.onNativeFileSaved && window.onNativeFileSaved(false, '')", null);
                        }
                    });
                } finally {
                    pendingSaveBytes = null;
                }
            } else {
                pendingSaveBytes = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private String detectInternetGuardReason() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
            if (cm == null) return "";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                android.net.Network[] nets = cm.getAllNetworks();
                if (nets != null) {
                    for (android.net.Network n : nets) {
                        android.net.NetworkCapabilities nc = cm.getNetworkCapabilities(n);
                        if (nc == null) continue;
                        if (nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_CELLULAR)
                                && nc.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET)) {
                            return "CELLULAR";
                        }
                        if ((nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI)
                                || nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_ETHERNET))
                                && nc.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED)) {
                            return "WIFI_INTERNET";
                        }
                    }
                }
            }
        } catch (Exception ignored) {}
        return "";
    }

    private void notifyWebViewInternetState() {
        final String reason = detectInternetGuardReason();
        final boolean blocked = !reason.isEmpty();
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(
                    "window.onNativeInternetStateChanged && window.onNativeInternetStateChanged(" + blocked + ", '" + reason + "')",
                    null
                );
            }
        });
    }

    private void registerOfflineInternetGuard() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
            if (cm == null) return;
            offlineGuardCallback = new android.net.ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(android.net.Network network) {
                    notifyWebViewInternetState();
                }
                @Override
                public void onLost(android.net.Network network) {
                    notifyWebViewInternetState();
                }
                @Override
                public void onCapabilitiesChanged(android.net.Network network, android.net.NetworkCapabilities networkCapabilities) {
                    notifyWebViewInternetState();
                }
            };
            android.net.NetworkRequest req = new android.net.NetworkRequest.Builder().build();
            cm.registerNetworkCallback(req, offlineGuardCallback);
        } catch (Exception ignored) {}
    }

    @Override
    public void onResume() {
        super.onResume();
        if (offlineGuardCallback == null) {
            registerOfflineInternetGuard();
        }
        notifyWebViewInternetState();
    }

    @Override
    public void onDestroy() {
        if (offlineGuardCallback != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            try {
                android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
                if (cm != null) cm.unregisterNetworkCallback(offlineGuardCallback);
            } catch (Exception ignored) {}
        }
        if (usbPermissionReceiver != null) {
            try { unregisterReceiver(usbPermissionReceiver); } catch (Exception ignored) {}
        }
        super.onDestroy();
    }
}
