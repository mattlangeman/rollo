package com.junctionstation.rollo;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.junctionstation.rollo.plugins.ContactOpener;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ContactOpener.class);
        super.onCreate(savedInstanceState);
    }
}
