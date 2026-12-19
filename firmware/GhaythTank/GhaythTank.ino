// Ghayth | HC-SR04 over USB serial, 5 V Arduino Uno R3
// TRIG -> D9, ECHO -> D10, VCC -> 5V, GND -> GND.
#include <Arduino.h>

const uint8_t TRIG = 9;
const uint8_t ECHO = 10;
const uint8_t COUNT = 5;

// The host sends one status byte for each valid measurement.
char plan = 'X';
unsigned long lastPlan = 0;

void light(bool usable) {
  while (Serial.available()) {
    const char cmd = Serial.read();
    if (cmd == 'W' || cmd == 'C' || cmd == 'X') {
      plan = cmd;
      lastPlan = millis();
    }
  }
  if (!usable || millis() - lastPlan > 3000UL) plan = 'X';
  const bool on = plan == 'W' || (plan == 'C' && ((millis() / 380UL) % 2UL));
  digitalWrite(LED_BUILTIN, on ? HIGH : LOW);
}

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, LOW);
  pinMode(TRIG, OUTPUT);
  digitalWrite(TRIG, LOW);
  pinMode(ECHO, INPUT);
  Serial.begin(115200);
  delay(250);
}

uint16_t distanceMM() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(3);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(12);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 26000UL);
  // Nominal round trip of 58 microseconds per centimetre.
  if (us < 116 || us > 23200UL) return 0;
  return (us * 10UL + 29UL) / 58UL;
}

void loop() {
  light(true);
  uint16_t mm[COUNT];
  uint8_t n = 0;
  for (uint8_t k = 0; k < COUNT; ++k) {
    uint16_t d = distanceMM();
    if (d) {
      uint8_t i = n;
      while (i > 0 && mm[i - 1] > d) {
        mm[i] = mm[i - 1];
        --i;
      }
      mm[i] = d;
      ++n;
    }
    delay(78);
    light(true);
  }
  Serial.print(F("GHAYTH,"));
  if (n < 4) {
    light(false);
    Serial.println(F("NO_ECHO"));
    return;
  }
  uint16_t spread = mm[n - 1] - mm[0];
  if (spread > 10) {
    light(false);
    Serial.println(F("UNSTABLE"));
    return;
  }
  uint16_t median = (mm[(n - 1) / 2] + mm[n / 2] + 1) / 2;
  Serial.print(median);
  Serial.print(',');
  Serial.println(spread);
}
