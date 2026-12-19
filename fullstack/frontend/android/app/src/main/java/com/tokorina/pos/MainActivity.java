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
    private static final int REQ_BACKUP_FOLDER_PICKER = 2003;
    private static final String ACTION_USB_PERMISSION = "com.tokorina.pos.USB_PERMISSION";
    private static final java.util.UUID SPP_UUID = java.util.UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private android.webkit.WebView activePrintWebView;
    private String pendingUsbReceiptText;
    private boolean pendingUsbAutoCut = true;
    private boolean pendingUsbOpenDrawer = false;
    private String pendingUsbFallbackHtml;
    private String pendingUsbJobTitle;
    private final java.util.concurrent.ExecutorService printQueueExecutor = java.util.concurrent.Executors.newSingleThreadExecutor();
    private final java.util.concurrent.ExecutorService printExecutor = java.util.concurrent.Executors.newCachedThreadPool();
    private android.content.BroadcastReceiver usbPermissionReceiver;
    private byte[] pendingSaveBytes;
    private String pendingSaveFilename;
    private android.net.ConnectivityManager.NetworkCallback offlineGuardCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Jalankan server SQLite + HTTP + WebSocket lokal di dalam APK sebelum WebView dimuat
        PosLocalServer.startIfNeeded(this);
        super.onCreate(savedInstanceState);
        try {
            getWindow().getDecorView().setBackgroundColor(android.graphics.Color.parseColor("#0b1329"));
        } catch (Exception ignored) {}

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
            this.bridge.getWebView().setBackgroundColor(android.graphics.Color.parseColor("#0b1329"));
            android.webkit.WebSettings ws = this.bridge.getWebView().getSettings();
            if (ws != null) {
                ws.setTextZoom(100);
            }
            this.bridge.getWebView().addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface
                public String getDeviceId() {
                    try {
                        String aid = android.provider.Settings.Secure.getString(
                            getContentResolver(),
                            android.provider.Settings.Secure.ANDROID_ID
                        );
                        return aid != null ? aid : "";
                    } catch (Exception e) {
                        return "";
                    }
                }
            }, "AndroidLicense");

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
                public void pickBackupFolder() {
                    runOnUiThread(() -> {
                        try {
                            android.content.Intent intent = new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT_TREE);
                            intent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION
                                    | android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                                    | android.content.Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                                    | android.content.Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
                            startActivityForResult(intent, REQ_BACKUP_FOLDER_PICKER);
                        } catch (Exception e) {
                            android.widget.Toast.makeText(MainActivity.this, "Gagal membuka pemilih folder: " + e.getMessage(), android.widget.Toast.LENGTH_LONG).show();
                        }
                    });
                }

                @android.webkit.JavascriptInterface
                public String getBackupFolderLabel() {
                    return PosDatabaseHelper.getCustomBackupFolderLabel(MainActivity.this);
                }

                @android.webkit.JavascriptInterface
                public void clearBackupFolder() {
                    PosDatabaseHelper.clearCustomBackupFolder(MainActivity.this);
                    runOnUiThread(() -> android.widget.Toast.makeText(MainActivity.this, "Lokasi backup dikembalikan ke folder internal tablet.", android.widget.Toast.LENGTH_SHORT).show());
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
                                    String safeTitle = (jobTitle != null && !jobTitle.isEmpty()) ? jobTitle : "Laporan_F.OS_26";
                                    android.print.PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeTitle);
                                    android.print.PrintAttributes.Builder attrBuilder = new android.print.PrintAttributes.Builder()
                                            .setMinMargins(android.print.PrintAttributes.Margins.NO_MARGINS);
                                    if (html != null && (html.contains("landscape") || html.contains("330mm 215mm"))) {
                                        attrBuilder.setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4.asLandscape());
                                    } else {
                                        attrBuilder.setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4);
                                    }
                                    pm.print(safeTitle, adapter, attrBuilder.build());
                                }
                            }
                        });
                        activePrintWebView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                    });
                }

                @android.webkit.JavascriptInterface
                public boolean hasValidatedInternet() {
                    try {
                        android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
                        if (cm == null) return false;
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            android.net.Network active = cm.getActiveNetwork();
                            if (active == null) return false;
                            android.net.NetworkCapabilities caps = cm.getNetworkCapabilities(active);
                            return caps != null
                                    && caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET)
                                    && caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED);
                        }
                        return false;
                    } catch (Exception e) {
                        return false;
                    }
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
                    return printEscPosReceiptFull(receiptText, autoCut, false, fallbackHtml, jobTitle, connMode, btAddress, logoBase64);
                }

                @android.webkit.JavascriptInterface
                public String printEscPosReceiptFull(final String receiptText, final boolean autoCut, final boolean openDrawer, final String fallbackHtml, final String jobTitle, final String connMode, final String btAddress, final String logoBase64) {
                    final String mode = (connMode != null && !connMode.isEmpty()) ? connMode.toLowerCase(java.util.Locale.US) : "auto";
                    printQueueExecutor.execute(() -> {
                        if ("bluetooth".equals(mode)) {
                            String btRes = sendEscPosViaBluetooth(receiptText, autoCut, openDrawer, btAddress, logoBase64);
                            if ("PRINTED_BT".equals(btRes)) return;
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
                                            pendingUsbOpenDrawer = openDrawer;
                                            pendingUsbFallbackHtml = fallbackHtml;
                                            pendingUsbJobTitle = jobTitle;
                                            int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? android.app.PendingIntent.FLAG_MUTABLE : 0;
                                            android.app.PendingIntent pi = android.app.PendingIntent.getBroadcast(MainActivity.this, 0, new android.content.Intent(ACTION_USB_PERMISSION), flags);
                                            usbManager.requestPermission(device, pi);
                                            return;
                                        }
                                        android.hardware.usb.UsbDeviceConnection conn = usbManager.openDevice(device);
                                        if (conn != null && conn.claimInterface(targetIface, true)) {
                                            java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                                            bos.write(new byte[]{0x1B, 0x40}); // ESC @ Init
                                            if (openDrawer) {
                                                bos.write(new byte[]{0x1B, 0x70, 0x00, 0x19, (byte) 0xFA}); // Kick Cash Drawer Pin 2
                                                bos.write(new byte[]{0x1B, 0x70, 0x01, 0x19, (byte) 0xFA}); // Kick Cash Drawer Pin 5
                                            }
                                            byte[] logoBytes = buildEscPosLogoBytes(logoBase64, 240);
                                            if (logoBytes.length > 0) bos.write(logoBytes);
                                            bos.write(receiptText.getBytes("UTF-8"));
                                            bos.write(new byte[]{0x0A, 0x0A, 0x0A, 0x0A});
                                            if (autoCut) {
                                                bos.write(new byte[]{0x1D, 0x56, 0x42, 0x03}); // GS V B 3 (Epson/Xprinter feed & cut)
                                                bos.write(new byte[]{0x1D, 0x56, 0x00});       // GS V 0 (Universal thermal full/partial cut)
                                            }
                                            byte[] payload = bos.toByteArray();
                                            conn.bulkTransfer(targetEp, payload, payload.length, 1500);
                                            conn.releaseInterface(targetIface);
                                            conn.close();
                                            return;
                                        }
                                    }
                                }
                            }
                        } catch (Exception ignored) {}
                        if (!"usb".equals(mode) && !"bluetooth".equals(mode)) {
                            String btRes = sendEscPosViaBluetooth(receiptText, autoCut, openDrawer, btAddress, logoBase64);
                            if ("PRINTED_BT".equals(btRes)) return;
                        }
                        if (fallbackHtml != null && !fallbackHtml.isEmpty()) {
                            loadAndPrintHtml(fallbackHtml, jobTitle);
                        }
                    });
                    return "QUEUED_FAST";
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
                        String safeTitle = (jobTitle != null && !jobTitle.isEmpty()) ? jobTitle : "Laporan_F.OS_26";
                        android.print.PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeTitle);
                        android.print.PrintAttributes.Builder attrBuilder = new android.print.PrintAttributes.Builder()
                                .setMinMargins(android.print.PrintAttributes.Margins.NO_MARGINS);
                        if (html != null && (html.contains("landscape") || html.contains("330mm 215mm"))) {
                            attrBuilder.setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4.asLandscape());
                        } else {
                            attrBuilder.setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4);
                        }
                        pm.print(safeTitle, adapter, attrBuilder.build());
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
                            if (pendingUsbOpenDrawer) {
                                bos.write(new byte[]{0x1B, 0x70, 0x00, 0x19, (byte) 0xFA});
                                bos.write(new byte[]{0x1B, 0x70, 0x01, 0x19, (byte) 0xFA});
                            }
                            bos.write(receiptText.getBytes("UTF-8"));
                            bos.write(new byte[]{0x0A, 0x0A, 0x0A, 0x0A});
                            if (autoCut) {
                                bos.write(new byte[]{0x1D, 0x56, 0x42, 0x03});
                                bos.write(new byte[]{0x1D, 0x56, 0x00});
                            }
                            byte[] payload = bos.toByteArray();
                            conn.bulkTransfer(targetEp, payload, payload.length, 1500);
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
    private String sendEscPosViaBluetooth(final String receiptText, final boolean autoCut, final boolean openDrawer, final String targetAddress, final String logoBase64) {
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
                            || nm.contains("mpt") || nm.contains("mtp") || nm.contains("btp")
                            || nm.contains("xp-") || nm.contains("xprinter") || nm.contains("gprinter")
                            || nm.contains("epson") || nm.contains("tm-") || nm.contains("58") || nm.contains("80")
                            || nm.contains("thermal") || nm.contains("panda") || nm.contains("eppos")
                            || nm.contains("kassen") || nm.contains("vsc") || nm.contains("iware")
                            || nm.contains("zjiang") || nm.contains("pt-") || nm.contains("receipt")) {
                        chosen = d;
                        break;
                    }
                }
            }
            if (chosen == null) return "BT_NO_PRINTER";

            try { bt.cancelDiscovery(); } catch (Exception ignored) {}
            final android.bluetooth.BluetoothDevice finalChosen = chosen;
            final android.bluetooth.BluetoothSocket[] sockHolder = new android.bluetooth.BluetoothSocket[1];
            // Timeout 4.5 detik di background thread (UI tidak freeze) + fallback insecure RFCOMM untuk printer thermal portable
            java.util.concurrent.Future<Boolean> connFuture = printExecutor.submit(() -> {
                try {
                    android.bluetooth.BluetoothSocket s1 = finalChosen.createRfcommSocketToServiceRecord(SPP_UUID);
                    sockHolder[0] = s1;
                    s1.connect();
                    return true;
                } catch (Exception e1) {
                    try { if (sockHolder[0] != null) sockHolder[0].close(); } catch (Exception ignored) {}
                    android.bluetooth.BluetoothSocket s2 = finalChosen.createInsecureRfcommSocketToServiceRecord(SPP_UUID);
                    sockHolder[0] = s2;
                    s2.connect();
                    return true;
                }
            });
            try {
                connFuture.get(4500, java.util.concurrent.TimeUnit.MILLISECONDS);
                socket = sockHolder[0];
            } catch (Exception timeoutEx) {
                try { if (sockHolder[0] != null) sockHolder[0].close(); } catch (Exception ignored) {}
                connFuture.cancel(true);
                return "BT_TIMEOUT";
            }
            java.io.OutputStream os = socket.getOutputStream();
            java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
            bos.write(new byte[]{0x1B, 0x40});
            if (openDrawer) {
                bos.write(new byte[]{0x1B, 0x70, 0x00, 0x19, (byte) 0xFA}); // Kick Cash Drawer Pin 2
                bos.write(new byte[]{0x1B, 0x70, 0x01, 0x19, (byte) 0xFA}); // Kick Cash Drawer Pin 5
            }
            byte[] logoBytes = buildEscPosLogoBytes(logoBase64, 240);
            if (logoBytes.length > 0) bos.write(logoBytes);
            bos.write(receiptText.getBytes("UTF-8"));
            bos.write(new byte[]{0x0A, 0x0A, 0x0A, 0x0A});
            if (autoCut) {
                bos.write(new byte[]{0x1D, 0x56, 0x42, 0x03}); // GS V B 3 (Epson/Xprinter feed & cut)
                bos.write(new byte[]{0x1D, 0x56, 0x00});       // GS V 0 (Universal thermal full/partial cut)
            }
            os.write(bos.toByteArray());
            os.flush();
            try { Thread.sleep(300); } catch (InterruptedException ignored) {}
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
        if (requestCode == REQ_BACKUP_FOLDER_PICKER) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                android.net.Uri treeUri = data.getData();
                try {
                    int takeFlags = android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION | android.content.Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
                    getContentResolver().takePersistableUriPermission(treeUri, takeFlags);
                } catch (Exception ignored) {}
                final String label = PosDatabaseHelper.saveCustomBackupFolder(MainActivity.this, treeUri);
                printExecutor.execute(() -> {
                    PosLocalServer.triggerImmediateDailyBackupSync();
                    runOnUiThread(() -> {
                        android.widget.Toast.makeText(MainActivity.this, "✅ Lokasi backup otomatis: " + label, android.widget.Toast.LENGTH_LONG).show();
                        if (getBridge() != null && getBridge().getWebView() != null) {
                            String safeJs = label.replace("\\", "\\\\").replace("'", "\\'");
                            getBridge().getWebView().evaluateJavascript("window.onNativeBackupFolderChanged && window.onNativeBackupFolderChanged(true, '" + safeJs + "')", null);
                        }
                    });
                });
            }
            return;
        }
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

    private java.util.concurrent.ScheduledExecutorService internetCheckExecutor;
    private volatile boolean lastInternetState = false;

    private boolean checkRealInternetAccess() {
        // 1. Cek validasi sistem Android: apakah ada jaringan yang terbukti memiliki akses internet
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
            if (cm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                android.net.Network activeNet = cm.getActiveNetwork();
                if (activeNet != null) {
                    android.net.NetworkCapabilities nc = cm.getNetworkCapabilities(activeNet);
                    if (nc != null && nc.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED)) {
                        return true;
                    }
                }
            }
        } catch (Exception ignored) {}

        // 2. Active Socket Probe ke DNS publik (8.8.8.8:53) dengan timeout 1000ms.
        // - Hotspot lokal tanpa internet: socket ini PASTI timeout/gagal -> TIDAK DIBLOKIR.
        // - Wi-Fi lokal toko tanpa internet: socket ini PASTI timeout/gagal -> TIDAK DIBLOKIR.
        // - Jika ada internet nyata (Wi-Fi publik / Data Seluler berkuota): socket ini BERHASIL -> DIBLOKIR.
        try (java.net.Socket socket = new java.net.Socket()) {
            socket.connect(new java.net.InetSocketAddress("8.8.8.8", 53), 1000);
            return true;
        } catch (Exception ignored) {}

        try (java.net.Socket socket = new java.net.Socket()) {
            socket.connect(new java.net.InetSocketAddress("1.1.1.1", 53), 1000);
            return true;
        } catch (Exception ignored) {}

        return false;
    }

    private String detectInternetGuardReason() {
        return lastInternetState ? "INTERNET" : "";
    }

    private void notifyWebViewInternetState(final boolean blocked) {
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(
                    "window.onNativeInternetStateChanged && window.onNativeInternetStateChanged(" + blocked + ", 'INTERNET')",
                    null
                );
            }
        });
    }

    private void triggerImmediateInternetCheck() {
        if (internetCheckExecutor != null && !internetCheckExecutor.isShutdown()) {
            internetCheckExecutor.execute(() -> {
                try {
                    boolean hasInternet = checkRealInternetAccess();
                    if (hasInternet != lastInternetState) {
                        lastInternetState = hasInternet;
                        notifyWebViewInternetState(hasInternet);
                    }
                } catch (Exception ignored) {}
            });
        }
    }

    private synchronized void startInternetChecker() {
        if (internetCheckExecutor == null || internetCheckExecutor.isShutdown()) {
            internetCheckExecutor = java.util.concurrent.Executors.newSingleThreadScheduledExecutor();
            internetCheckExecutor.scheduleWithFixedDelay(() -> {
                try {
                    boolean hasInternet = checkRealInternetAccess();
                    if (hasInternet != lastInternetState) {
                        lastInternetState = hasInternet;
                        notifyWebViewInternetState(hasInternet);
                    }
                } catch (Exception ignored) {}
            }, 300, 2500, java.util.concurrent.TimeUnit.MILLISECONDS);
        }
    }

    private synchronized void stopInternetChecker() {
        if (internetCheckExecutor != null && !internetCheckExecutor.isShutdown()) {
            internetCheckExecutor.shutdownNow();
            internetCheckExecutor = null;
        }
    }

    private void registerOfflineInternetGuard() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
            if (cm == null) return;
            offlineGuardCallback = new android.net.ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(android.net.Network network) {
                    triggerImmediateInternetCheck();
                }
                @Override
                public void onLost(android.net.Network network) {
                    triggerImmediateInternetCheck();
                }
                @Override
                public void onCapabilitiesChanged(android.net.Network network, android.net.NetworkCapabilities networkCapabilities) {
                    triggerImmediateInternetCheck();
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
        startInternetChecker();
        triggerImmediateInternetCheck();
    }

    @Override
    public void onDestroy() {
        stopInternetChecker();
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
