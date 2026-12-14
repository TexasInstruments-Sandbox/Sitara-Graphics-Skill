# BeagleBone Black Wireless 2 sample

The board owner identified this unit as a BeagleBone Black Wireless 2. The PCB revision is unconfirmed. The supplied [top photograph](board.png) is a 1309 × 2048 PNG exported from the even-lighting version of exposure AR506602. Ethernet is at the top, USB at the bottom. The [manifest](board.json) binds the markers to this image by SHA-256. All detail views use the same photograph.

| Markers | Evidence |
| --- | --- |
| 01 | The package reads SITARA and AM6254A. [TI's AM62x data sheet, table 4-1](https://www.ti.com/lit/ds/symlink/am625.pdf#page=7) identifies the quad-core Cortex-A53 variant. The [AM625 product page](https://www.ti.com/product/AM625) lists Linux support. |
| 02 | The marking DP83867IR matches the [TI Ethernet PHY](https://www.ti.com/product/DP83867IR). The example makes no throughput claim about the board. |
| 03 | The photographed EMMC16G-MW28 package matches the 16 GB entry in [Kingston's eMMC catalog](https://www.kingston.com/en/embedded/emmc-embedded-flash). |
| 04 | The inverted Kingston marking D2516AN9EXGXN matches the [embedded DRAM catalog](https://www.kingston.com/en/embedded/embedded-dram). |
| 05–08 | The RJ45 shell, USB Host legend, DC-5V jack and RXD/GND/TXD markings identify the connectors. |
| 09–10 | P8 is printed at the lower right and P9 at the lower left. The close-ups show those designations while the markers point to the center of each row. |
| 11–12 | RESET is printed beside the right-hand switch. The four LEDs are numbered in the silkscreen. |

This is a visual component index. Verify electrical connections, firmware behavior and pin functions in documentation for the matching hardware revision.
