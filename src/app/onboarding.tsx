import { useRef, useState, useEffect } from "react";
import {
  AccessibilityInfo,
  useWindowDimensions,
  type NativeScrollEvent,
} from "react-native";
import { router } from "expo-router";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { Bluetooth, Activity, Cpu, ChevronRight } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Button, ButtonText, ButtonIcon } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Image } from "@/components/ui/image";
import { SafeAreaView } from "@/components/ui/safe-area-view";
import { ScrollView } from "@/components/ui/scroll-view";
import { VStack } from "@/components/ui/vstack";

import { OnboardingPage } from "../components/onboarding/OnboardingPage";
import { ProgressDots } from "../components/onboarding/ProgressDots";
import { setOnboardingComplete } from "../lib/onboarding";

const sspMark = require("../../assets/brand/ssp-mark.png");

type Page = {
  icon: typeof Bluetooth;
  title: string;
  subtitle: string;
};

const PAGES: Page[] = [
  {
    icon: Bluetooth,
    title: "Know your device is ready",
    subtitle:
      "Connect your SSP-S1 tracker and see the device state before activity begins.",
  },
  {
    icon: Activity,
    title: "Capture performance in the field",
    subtitle:
      "Follow live movement and location data while your SSP device records the session.",
  },
  {
    icon: Cpu,
    title: "Keep every tracker field-ready",
    subtitle:
      "Review diagnostics and firmware status in the same app as performance sessions.",
  },
];

export default function Onboarding() {
  const { width } = useWindowDimensions();
  const [activePage, setActivePage] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const lastIndex = PAGES.length - 1;
  const isLast = activePage === lastIndex;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (val) => setReduceMotion(!!val),
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const goToPage = (index: number) => {
    const clamped = Math.max(0, Math.min(index, lastIndex));
    scrollRef.current?.scrollTo({ x: clamped * width, animated: !reduceMotion });
    void impactAsync(ImpactFeedbackStyle.Light);
  };

  const onScroll = (e: { nativeEvent: NativeScrollEvent }) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    if (idx !== activePage && idx >= 0 && idx <= lastIndex) {
      setActivePage(idx);
    }
  };

  const goToGetStarted = () => {
    void impactAsync(ImpactFeedbackStyle.Light);
    void setOnboardingComplete();
    router.push("/get-started");
  };

  const goToLogin = () => {
    void impactAsync(ImpactFeedbackStyle.Light);
    void setOnboardingComplete();
    router.push("/auth");
  };

  // Demo-only: skip auth (not yet wired) and jump straight into the coach
  // dashboard so the app can be demoed end-to-end. Remove once Supabase auth
  // is live.
  const skipToMain = () => {
    void impactAsync(ImpactFeedbackStyle.Light);
    void setOnboardingComplete();
    router.replace("/(coach)/(tabs)/home");
  };

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      // Explicit flex guarantees a bounded height for the whole tree. The
      // SafeAreaView is a react-native-safe-area-context fabric component;
      // relying on className alone for flex:1 is fragile, and without a
      // bounded root every flex:1 child below collapses to 0 (which is what
      // hides the entire carousel). style is always forwarded, so use it for
      // the layout-critical prop and keep className for the background.
      style={{ flex: 1 }}
      className="bg-background"
    >
      <VStack style={{ flex: 1 }}>
        {/* Top bar: restrained identity + skip */}
        <HStack className="items-center justify-between px-6 pb-2 pt-2">
          <HStack space="sm" className="items-center">
            <Image
              source={sspMark}
              size="2xs"
              resizeMode="contain"
              accessible={false}
            />
            <Heading size="md" className="text-foreground">
              SSP
            </Heading>
          </HStack>
          {!isLast ? (
            <Button
              variant="ghost"
              size="sm"
              onPress={() => goToPage(lastIndex)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <ButtonText className="text-muted-foreground">Skip</ButtonText>
            </Button>
          ) : (
            <Box className="h-8 w-16" />
          )}
        </HStack>

        {/* Carousel — must take every pixel between header and footer. */}
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          style={{ flex: 1 }}
        >
          {PAGES.map((page, i) => (
            <Box key={i} style={{ width }}>
              <OnboardingPage
                icon={page.icon}
                title={page.title}
                subtitle={page.subtitle}
                active={i === activePage}
                motionEnabled={!reduceMotion}
              />
            </Box>
          ))}
        </ScrollView>

        {/* Bottom controls */}
        <VStack space="lg" className="px-6 pb-6 pt-4">
          <ProgressDots
            count={PAGES.length}
            active={activePage}
            onPress={goToPage}
          />
          <VStack space="sm">
            <Button
              variant="default"
              size="lg"
              onPress={isLast ? goToGetStarted : () => goToPage(activePage + 1)}
            >
              <ButtonText>{isLast ? "Get started" : "Next"}</ButtonText>
              {!isLast && <ButtonIcon as={ChevronRight} />}
            </Button>
            {isLast && (
              <Button variant="outline" size="lg" onPress={goToLogin}>
                <ButtonText>Log in</ButtonText>
              </Button>
            )}
            {isLast && __DEV__ && (
              <Button
                variant="link"
                size="sm"
                onPress={skipToMain}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <ButtonText>Skip to main app</ButtonText>
              </Button>
            )}
          </VStack>
        </VStack>
      </VStack>
    </SafeAreaView>
  );
}
