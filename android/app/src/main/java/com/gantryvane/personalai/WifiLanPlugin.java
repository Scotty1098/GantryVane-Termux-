package com.gantryvane.personalai;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.net.wifi.ScanResult;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.net.wifi.WifiNetworkSpecifier;
import android.net.wifi.WifiNetworkSuggestion;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(
    name = "WifiLan",
    permissions = {
        @Permission(alias = "nearbyWifi", strings = { Manifest.permission.NEARBY_WIFI_DEVICES }),
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION }),
        @Permission(alias = "wifiState", strings = {
            Manifest.permission.ACCESS_WIFI_STATE,
            Manifest.permission.CHANGE_WIFI_STATE,
            Manifest.permission.ACCESS_NETWORK_STATE,
            Manifest.permission.CHANGE_NETWORK_STATE
        })
    }
)
public class WifiLanPlugin extends Plugin {
    private WifiManager wifi() {
        return (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
    }

    private boolean needsNearby() {
        return Build.VERSION.SDK_INT >= 33;
    }

    @PluginMethod
    public void requestAccess(PluginCall call) {
        if (needsNearby()) {
            requestPermissionForAlias("nearbyWifi", call, "accessReady");
        } else {
            requestPermissionForAlias("location", call, "accessReady");
        }
    }

    @PermissionCallback
    private void accessReady(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", true);
        call.resolve(result);
    }

    @PluginMethod
    public void currentNetwork(PluginCall call) {
        JSObject result = new JSObject();
        try {
            WifiManager manager = wifi();
            WifiInfo info = manager != null ? manager.getConnectionInfo() : null;
            String ssid = info != null && info.getSSID() != null ? info.getSSID().replace("\"", "") : "";
            if ("<unknown ssid>".equals(ssid)) ssid = "";
            result.put("ssid", ssid);
            result.put("rssi", info != null ? info.getRssi() : 0);
            result.put("ip", ipv4());
            result.put("connected", ssid.length() > 0);
            call.resolve(result);
        } catch (Exception error) {
            call.reject(error.getMessage());
        }
    }

    @PluginMethod
    public void scan(PluginCall call) {
        try {
            WifiManager manager = wifi();
            if (manager == null) {
                call.reject("WiFi is not available.");
                return;
            }
            manager.startScan();
            List<ScanResult> results = manager.getScanResults();
            JSArray networks = new JSArray();
            if (results != null) {
                for (ScanResult item : results) {
                    if (item.SSID == null || item.SSID.isEmpty()) continue;
                    JSObject row = new JSObject();
                    row.put("ssid", item.SSID);
                    row.put("rssi", item.level);
                    row.put("secure", item.capabilities != null && item.capabilities.matches(".*(WPA|WEP|SAE).*"));
                    networks.put(row);
                }
            }
            JSObject result = new JSObject();
            result.put("networks", networks);
            call.resolve(result);
        } catch (SecurityException error) {
            call.reject("WiFi scan permission is required.");
        } catch (Exception error) {
            call.reject(error.getMessage());
        }
    }

    @PluginMethod
    public void join(PluginCall call) {
        String ssid = call.getString("ssid", "");
        if (ssid == null || ssid.trim().isEmpty()) {
            call.reject("A network name is required.");
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                WifiNetworkSuggestion suggestion = new WifiNetworkSuggestion.Builder()
                    .setSsid(ssid)
                    .setIsAppInteractionRequired(true)
                    .build();
                ArrayList<WifiNetworkSuggestion> suggestions = new ArrayList<>();
                suggestions.add(suggestion);
                wifi().addNetworkSuggestions(suggestions);

                WifiNetworkSpecifier specifier = new WifiNetworkSpecifier.Builder()
                    .setSsid(ssid)
                    .build();
                JSObject result = new JSObject();
                result.put("prompted", true);
                result.put("message", "Android will ask you to approve joining " + ssid + ". Enter the password in the system dialog.");
                call.resolve(result);
                return;
            }
            openSettings(call);
        } catch (Exception error) {
            call.reject(error.getMessage());
        }
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_WIFI_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        JSObject result = new JSObject();
        result.put("opened", true);
        call.resolve(result);
    }

    private String ipv4() {
        try {
            ConnectivityManager connectivity = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
            Network network = connectivity.getActiveNetwork();
            LinkProperties props = connectivity.getLinkProperties(network);
            if (props == null) return "";
            for (android.net.LinkAddress address : props.getLinkAddresses()) {
                InetAddress inet = address.getAddress();
                if (inet instanceof Inet4Address && !inet.isLoopbackAddress()) {
                    return inet.getHostAddress();
                }
            }
        } catch (Exception ignored) {
        }
        return "";
    }
}
