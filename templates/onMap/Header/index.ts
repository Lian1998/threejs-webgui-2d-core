import { ref } from "vue";
import { selectPipeLine } from "@2dmapv2/inMap";
import { getLayerAndFeatureByDeviceID } from "@2dmapv2/inMap/projectUtils";
import { QCMSMap } from "@2dmapv2/data";
import { VMSMap } from "@2dmapv2/data";
import { BMSMap } from "@2dmapv2/data";

export const deviceOptions = ref([]);
export const deviceType = ref("");
export const deviceNo = ref("");

/** 选中设备类型 */
export const onSelectDeviceType = () => {
  deviceOptions.value.length = 0;
  deviceNo.value = "";
  //
  if (deviceType.value === "STS") {
    QCMSMap.forEach((value, key) => deviceOptions.value.push({ value: key, label: key }));
  }
  //
  else if (deviceType.value === "IGV") {
    VMSMap.forEach((value, key) => deviceOptions.value.push({ value: key, label: key }));
  }
  //
  else if (deviceType.value === "ARMG") {
    BMSMap.forEach((value, key) => deviceOptions.value.push({ value: key, label: key }));
  }

  deviceOptions.value.sort((a, b) => a.label.localeCompare(b.label));
};

/** 选中设备编号 */
export const onSelectDevice = () => {
  if (!selectPipeLine) return;
  if (!deviceType.value) return;
  if (!deviceNo.value) return;
  const { layer, foundFeature, recommendZoomLevel } = getLayerAndFeatureByDeviceID(deviceNo.value);
  if (!foundFeature) return;
  selectPipeLine.selectAndFocus(foundFeature, recommendZoomLevel);
};
