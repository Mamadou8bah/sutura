import { useEffect, useRef, useState } from "react";
import { CameraView, useCameraPermissions } from "expo-camera";
import { StyleSheet, View } from "react-native";
import { NativeText as Text, NativePressable as Pressable } from "./NativeControls";
import { useTheme } from "../context/ThemeContext";
import { PrimaryButton } from "./ui";
import { ScannerChrome } from "./ScannerChrome";

export function QrScanner({onCode,onManual,label}:{onCode:(value:string)=>void;onManual?:()=>void;label:string}) {
  const {colors}=useTheme(); const [permission,requestPermission]=useCameraPermissions();
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const [visible,setVisible]=useState(typeof document!=="undefined"&&!document.hidden);
  const ready=useRef(false),handled=useRef(false),alive=useRef(true);
  useEffect(()=>{
    alive.current=true;
    const visibility=()=>{ready.current=false;handled.current=false;setVisible(!document.hidden);};
    document.addEventListener("visibilitychange",visibility);
    return()=>{alive.current=false;ready.current=false;document.removeEventListener("visibilitychange",visibility);};
  },[]);
  const allow=async()=>{
    setBusy(true);setError("");
    try{const result=await requestPermission();if(alive.current&&!result.granted)setError("Allow camera access in this website's browser settings, then try again.");}
    catch{if(alive.current)setError("Camera access is unavailable. Open this app using HTTPS in Safari or Chrome and allow its camera.");}
    finally{if(alive.current)setBusy(false);}
  };
  return <View style={{gap:12}}>
    {permission?.granted&&!error&&visible ? <ScannerChrome label={label} height={360} ready={false} torch={false} onToggle={()=>{}} torchAvailable={false}>
      <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{barcodeTypes:["qr"]}}
        onCameraReady={()=>{ready.current=true;handled.current=false;}}
        onMountError={()=>{ready.current=false;setError("The camera could not start. Close other camera apps and try again.");}}
        onBarcodeScanned={({data})=>{if(alive.current&&ready.current&&!handled.current&&!document.hidden&&data){handled.current=true;ready.current=false;onCode(data);}}}/>
    </ScannerChrome> : <View style={{gap:16,padding:20,borderRadius:20,backgroundColor:colors.surfaceMuted}}>
      <Text style={{color:colors.primary,fontWeight:"600",fontSize:18}}>Camera access</Text>
      <Text accessibilityRole={error?"alert":undefined} style={{color:colors.slate500,lineHeight:21}}>{error||"Allow camera access to scan QR codes. Review and confirm before any payment is made."}</Text>
      <PrimaryButton loading={busy} disabled={busy} label={error?"Try camera again":"Allow camera"} onPress={()=>{void allow();}}/>
    </View>}
    {onManual&&<Pressable accessibilityRole="button" onPress={onManual} style={{minHeight:48,alignItems:"center",justifyContent:"center"}}><Text style={{color:colors.accentText}}>Enter reference or QR code</Text></Pressable>}
  </View>;
}
