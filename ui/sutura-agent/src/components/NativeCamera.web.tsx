import { useDeviceLock } from "../context/DeviceLockContext";
import { QrScanner } from "./QrScanner";
export default function NativeCamera({onCode,onManual}:{onCode:(code:string)=>void;onManual:()=>void}) {
  const {unlocked}=useDeviceLock();
  return unlocked ? <QrScanner onCode={onCode} onManual={onManual} label="Place the customer's QR inside the frame"/> : null;
}
