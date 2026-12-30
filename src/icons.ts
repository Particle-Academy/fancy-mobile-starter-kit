import Check from "lucide-react-native/icons/check";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import CircleCheck from "lucide-react-native/icons/circle-check";
import CircleDashed from "lucide-react-native/icons/circle-dashed";
import CalendarClock from "lucide-react-native/icons/calendar-clock";
import House from "lucide-react-native/icons/house";
import ListFilter from "lucide-react-native/icons/list-filter";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import Send from "lucide-react-native/icons/send";
import Settings from "lucide-react-native/icons/settings";
import SquarePen from "lucide-react-native/icons/square-pen";
import Trash2 from "lucide-react-native/icons/trash-2";
import Wrench from "lucide-react-native/icons/wrench";
import { registerIcons } from "@particle-academy/react-native-fancy";

// Every icon the app uses. Import each one by itself: importing from "lucide-react-native"
// puts all of its icons in the app. The name to use is in kebab case: "chevron-right".
registerIcons({
  CalendarClock, Check, ChevronRight, CircleAlert, CircleCheck, CircleDashed, House, ListFilter,
  RefreshCw, Send, Settings, SquarePen, Trash2, Wrench,
});
