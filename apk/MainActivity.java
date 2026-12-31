package com.chris.cpay;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle state) {
        registerPlugin(CpayAppsPlugin.class);
        super.onCreate(state);
    }
}
