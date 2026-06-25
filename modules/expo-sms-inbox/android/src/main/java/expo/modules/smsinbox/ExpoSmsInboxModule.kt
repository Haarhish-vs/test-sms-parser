package expo.modules.smsinbox

import android.content.ContentResolver
import android.database.Cursor
import android.provider.Telephony
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ExpoSmsInboxModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("ExpoSmsInbox")

        AsyncFunction("getSmsList") {
            val context = appContext.reactContext ?: throw Exception("React context is null")
            val contentResolver: ContentResolver = context.contentResolver
            val smsList = mutableListOf<Map<String, Any>>()

            val projection = arrayOf(
                Telephony.Sms._ID,
                Telephony.Sms.ADDRESS,
                Telephony.Sms.BODY,
                Telephony.Sms.DATE,
                Telephony.Sms.TYPE
            )

            val cursor: Cursor? = contentResolver.query(
                Telephony.Sms.CONTENT_URI,
                projection,
                null,
                null,
                "${Telephony.Sms.DATE} DESC"
            )

            cursor?.use {
                val idIndex = it.getColumnIndexOrThrow(Telephony.Sms._ID)
                val addressIndex = it.getColumnIndexOrThrow(Telephony.Sms.ADDRESS)
                val bodyIndex = it.getColumnIndexOrThrow(Telephony.Sms.BODY)
                val dateIndex = it.getColumnIndexOrThrow(Telephony.Sms.DATE)
                val typeIndex = it.getColumnIndexOrThrow(Telephony.Sms.TYPE)

                while (it.moveToNext()) {
                    val sms = mapOf(
                        "id" to (it.getString(idIndex) ?: ""),
                        "address" to (it.getString(addressIndex) ?: ""),
                        "body" to (it.getString(bodyIndex) ?: ""),
                        "date" to it.getLong(dateIndex),
                        "type" to it.getInt(typeIndex)
                    )
                    smsList.add(sms)
                }
            }

            return@AsyncFunction smsList
        }
    }
}
