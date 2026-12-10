# Examples: calculations step by step

Here we look at some examples of how to design the power supply for a WLED-controlled addressable LED strip with the WLED Calculator. We move from simple examples to more complex ones. This page calculates the results live with the same core as the calculator; “Open in the calculator” takes over all inputs.

> Attention: These examples are not exhaustive and are only intended to illustrate some ideas that you can use in your setup.

## Example 1: A simple LED strip (3 metres with 30 LEDs/metre) {#Example1}

**Problem:** You want to create a simple LED strip with a length of 3 metres and 30 LEDs/metre. The power supply should be placed near the LED strip at a distance of approx. 50 cm. The full brightness of the strip should be used. For cost reasons, you decide on a simple WS2812B 5 V strip.

![Example 1: problem – power supply, controller and 3 m LED strip](example1_1)

**Solution:** With a length of 3 metres and 30 LEDs/m, a total of 90 LEDs have to be controlled. You enter the data into the calculator and get the result:

::calc led=ws2812b-5v&m=3&d=30&c=rgb&w=50&std=eu&vd=0.4

The LED power consumption is a maximum of 3.70 A. In addition, approximately 0.5 A will typically be necessary for the WLED controller. The power supply must therefore be able to deliver at least 4.2 A. Assume that you use a 10 A (50 watt) power supply, which you purchased with reserve for possible later extensions. In this case it is essential to use a fuse. The fuse suggested by the calculator has a nominal value of 5 A. The cable cross-section must be at least 0.34 mm². The calculator also says that one power feed point at the beginning of the LED strip is sufficient.

The fuse can be integrated in a separate fuse holder:

![Example 1: fuse in a separate fuse holder in the supply wire](example1_3)

Or if, for example, a controller with a fuse option is used (such as an [ABC! WLED Controller Board V43](https://shop.myhome-control.de/ABC-WLED-Controller-5-24-V)), the fuse can be used directly in the controller.

![Example 1: fuse directly in the controller](example1_4)

As a supplement, here is what changes if the distance between the power supply and the LED strip is increased to 1.50 m. In the results only the recommended cable cross-section changes from 0.34 mm² to 1 mm². This change is necessary to keep the voltage drop across the supply line low:

::calc led=ws2812b-5v&m=3&d=30&c=rgb&w=150&std=eu&vd=0.4

## Example 2: A 75 inch TV should have Ambilight, a total of 152 LEDs of type SK6812 RGBNW {#Example2}

**Problem:** You would like to equip your 75 inch TV with Ambilight (for details see, for example, [the Hyperion project](https://hyperion-project.org/forum/)). You want to control the LEDs with WLED. For better colour rendering, you choose the LED type SK6812 NW. Like many others, you decide that 30 LEDs/metre are sufficient. You want to place the power supply and the WLED controller under (or behind) the television (approx. 50 cm away from the LEDs).

![Example 2: problem – LED strip around a 75 inch TV](example2_1)

**Solution:** A 75 inch TV has side lengths of approx. 167 cm × 94 cm. With 30 LEDs/metre you can place 49 LEDs on a long side and 27 LEDs on a short side. In total there are 49 × 2 + 27 × 2 = 152 LEDs. You enter the data into the calculator, don't forget to select “RGB White + White” and you get the result:

::calc led=sk6812-rgbw-5v&n=152&d=30&c=rgbw&w=50&std=eu&vd=0.4&inj=20.20

It is noticeable that the calculator recommends 2 power injections to enable full brightness with “RGB White + White”: at the beginning and at the end of the strip. The results regarding recommended cable cross-section and fuse protection therefore only apply to the section between the power supply and the power distribution. To design the power distribution, we enter in the “Injections” step that from the power distribution to the LED strip at the beginning and at the end there is only a short piece of wire (20 cm). Each power injection can therefore be implemented with 0.34 mm² and must be protected with a 5 A fuse. The result is shown in the picture:

![Example 2: two fused injections at the beginning and at the end of the strip](example2_4)

The fuses can be integrated into the cable.

## Example 3: 18 metre WS28xx RGB FCOB LED strip 24 V (720 LEDs/m), two power supplies {#Example3}

**Problem:** In a room, RGB FCOB LED strips should be used under the ceiling as ambient lighting. The room size is 5 m × 4 m. A WS28xx FCOB strip with 720 LEDs/m should be used. The power supply must be placed low in the room, i.e. at a distance of approx. 2 m from the LED strip.

![Example 3: problem – strip under the ceiling of a 5 m × 4 m room](example3_1)

**Solution:** A total of (5 + 4) × 2 = 18 metres of LED strip must be used. For RGB FCOB strips, the specification 720 LEDs/m means that there are 240 LEDs of each colour (R, G, B) per metre. Therefore, as with LED strips with individual LEDs, we count 240 LEDs per metre. At 18 metres there are 18 × 240 = 4320 “RGB” LEDs. At 24 V the voltage drop can be higher, we choose 700 mV:

::calc led=cob-rgb-24v&m=18&d=240&c=rgb&w=200&std=eu&vd=0.7&inj=200.1100.200

The result shows that you need a total of almost 18 A and you have to implement 3 power injections: at the beginning, at the end and in the middle. In the middle in this case means in the opposite corner of the room. If you wanted to implement the whole thing with a single power supply, the length of the power lines from the power supply to the respective injection points would be 2 m, 11 m and 2 m (see the injections above). It is noticeable that a very thick cable is needed for the middle injection in order to keep the voltage drop small, and it still exceeds 700 mV. We therefore decide to place another power supply in the opposite corner of the room. This means that each power supply only supplies half of the LED strip, 4.5 metres in each direction:

![Example 3: two power supplies in opposite corners, 9 m of strip each](example3_4)

This means that each power supply supplies 9 metres of LED strip: 2160 LEDs must be entered into the calculator for each power supply:

::calc led=cob-rgb-24v&m=9&d=240&c=rgb&w=200&std=eu&vd=0.7&inj=10.10

The cable from the power supply to the LED strip must have a cross-section of 1.5 mm² and be protected with a 10 A fuse. The calculator suggests two power injections, once at the beginning and once at the end of the LED strip. In our case one power supply feeds two pieces of LED strip, but the power consumption is the same. Therefore, you can use the specifications from the calculator regarding injections directly: each power injection is kept short, must be at least 0.34 mm² and is protected with a 5 A fuse:

![Example 3: injections per power supply with 5 A fuses](example3_7)

Four issues should additionally be discussed:

- The 24 V line of the LED strip must be cut through at the red points. This ensures that no current can flow from one power supply to the other, for their trouble-free and safe operation.
- The total standby power consumption is approx. 10 watts (see the calculator results). Therefore, you should use relays to save electricity and protect the environment.
- The number of “equivalent” physical RGB LEDs is 4320 as calculated above. Since 24 V strips usually have 12 of them in a logical group (you can tell from the number of cut points per metre), the number of logical LEDs is 360. These can all be controlled by a single WLED controller; in the WLED software you specify the number of LEDs as 360.
- The power distribution can be done directly at each power supply, then 4 lines go up from each power supply, i.e. +24 V and GND for each 4.5 m LED section (1080 LEDs). For each segment you can calculate this using the calculator as follows:

::calc led=cob-rgb-24v&m=4.5&d=240&c=rgb&w=200&std=eu&vd=0.7

The whole thing can then be implemented, for example, with a controller, two 24 V relay boards and 4 × 5 A fuses from [MyHome-Control](https://shop.myhome-control.de):

![Example 3: implementation with a controller, two relay boards and four fuses](example3_9)

One aspect, namely the negative effect of ground loops, was not covered in this example. Take a look at the next example.

## Example 4: 2 × 20 metre WS2811 LED strips for a bowling lane; EMC: avoiding ground loops {#Example4}

**Problem:** A bowling lane should be illuminated from both sides with an RGB LED strip. The LED strips on both sides should always light up synchronously. The lane is approx. 20 m long and approx. 1 m wide. Since there is already pretty good white lighting, you decide on RGB strips without separate white LEDs. But you would like to have the option of operating the LEDs at full brightness as RGB white too.

![Example 4: problem – bowling lane with strips on both sides](example4_1)

**Solution:** You use WS2811 RGB strips with 30 LEDs/m. This means you have 600 LEDs (= 20 m × 30 LEDs/m) per side. If you enter this information into the calculator, the calculated current is 8.13 A per side and it has to be fed in from the front and from the back:

::calc led=ws2811-12v&m=20&d=30&c=rgb&w=50&std=eu&vd=0.9&inj=50.2000

If the power supply is placed at the front, the length of the cable to the rear is approx. 20 metres for each side:

![Example 4: power supply at the front, 20 m supply wire to the rear](example4_4)

This would require a very large cable cross-section (6 mm²) in order to keep the voltage drop sufficiently low (see the injections above).

An alternative would be a second power supply, placed at the back, which would supply the second half of both LED strips directly from there. To do this, you would separate the 12 V in the middle of both strips (for safety reasons, so that both power supplies are decoupled):

![Example 4: second power supply at the back, 12 V separated in the middle](example4_5)

However, there is still a potential problem to consider: there is a continuous GND connection that basically covers the entire area of the bowling lane. This creates a so-called ground loop, i.e. a low-resistance, large-area loop formed by the ground connection. Such ground loops are problematic from an EMC perspective because they easily introduce interference into the circuit. This can lead to malfunctions of the LEDs. On the other hand, a continuous ground connection of all components is necessary for operation. The problem can be solved, for example, by using a separate power supply for each side at the rear end:

![Example 4: a separate power supply per side at the back, no ground loop](example4_6)

This means that all relevant GND connections remain present, but no ground loop is formed.

Now all cables can be dimensioned. The first power supply at the front (PSU1) supplies two strip halves with 300 LEDs each. The second and third power supplies (PSU2 and PSU3) also power 300 LEDs each. So we calculate the necessary cable and fuse for each half of the strip (300 LEDs each):

::calc led=ws2811-12v&m=10&d=30&c=rgb&w=50&std=eu&vd=0.9

A 0.34 mm² cable with a 5 A fuse is sufficient. However, the wire section between PSU1 and the power distribution to both LED strips must be dimensioned larger. With a 10 A power supply, a cross-section of 1.5 mm² is well dimensioned and typically well protected by the overload protection of the power supply. For more safety, or if the power supply can deliver much more than 10 A, a fuse can be used here.

For completeness: the data lines of the two strips can be connected to a single data output of the WLED controller, as both strips should always work synchronously.

The next picture shows an example implementation with an [ABC! WLED Controller (5–24 V)](https://shop.myhome-control.de/ABC-WLED-Controller-5-24-V) and a [fuse board](https://shop.myhome-control.de/Sicherungsboard-fuer-WLED-Controller/HW10010):

![Example 4: implementation with an ABC! WLED controller and a fuse board](example4_8)
