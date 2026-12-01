import { QrScanner } from "./QrScanner";
import { useDeviceLock } from "../context/DeviceLockContext";
export default function MerchantScanner({onCode}:{onCode:(value:string)=>void}) {
 const {unlocked}=useDeviceLock();
 return unlocked ? <QrScanner onCode={onCode} label="Place the merchant QR inside the frame"/> : null;
}
