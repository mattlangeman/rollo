package com.junctionstation.rollo.plugins

import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "ContactOpener")
class ContactOpener : Plugin() {

    @PluginMethod
    fun openContact(call: PluginCall) {
        val contactId = call.getString("contactId")

        if (contactId == null) {
            call.reject("contactId is required")
            return
        }

        try {
            val contactUri = Uri.withAppendedPath(
                ContactsContract.Contacts.CONTENT_URI,
                contactId
            )

            val intent = Intent(Intent.ACTION_VIEW, contactUri)
            activity.startActivity(intent)

            call.resolve()
        } catch (e: Exception) {
            call.reject("Failed to open contact: ${e.message}")
        }
    }

    @PluginMethod
    fun openUrl(call: PluginCall) {
        val url = call.getString("url")

        if (url == null) {
            call.reject("url is required")
            return
        }

        try {
            val uri = Uri.parse(url)
            val intent = Intent(Intent.ACTION_VIEW, uri)
            activity.startActivity(intent)

            call.resolve()
        } catch (e: Exception) {
            call.reject("Failed to open URL: ${e.message}")
        }
    }
}
