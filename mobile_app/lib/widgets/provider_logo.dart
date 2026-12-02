import 'package:flutter/material.dart';

class ProviderLogoWidget extends StatelessWidget {
  final String logo;
  final double size;

  const ProviderLogoWidget({
    Key? key,
    required this.logo,
    this.size = 44.0,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final l = logo.toLowerCase();

    Color bgColor = Colors.blueGrey;
    String text = 'GP';
    IconData? icon;

    if (l.contains('cfe')) {
      bgColor = const Color(0xFF059669); // Emerald CFE
      text = 'CFE';
    } else if (l.contains('telmex')) {
      bgColor = const Color(0xFF2563EB); // Telmex Blue
      text = 'TELMEX';
    } else if (l.contains('telcel')) {
      bgColor = const Color(0xFF1D4ED8); // Telcel Navy
      text = 'telcel';
    } else if (l.contains('movistar') || l.contains('movi')) {
      bgColor = const Color(0xFF0284C7); // Movistar Sky
      text = 'M';
    } else if (l.contains('att') || l.contains('at&t')) {
      bgColor = const Color(0xFF0891B2); // AT&T Cyan
      text = 'AT&T';
    } else if (l.contains('naturgy') || l.contains('gas')) {
      bgColor = const Color(0xFFD97706); // Naturgy Orange
      text = 'GAS';
    } else if (l.contains('izzi')) {
      bgColor = const Color(0xFFE11D48); // Izzi Rose
      text = 'izzi';
    } else if (l.contains('sky') || l.contains('vetv')) {
      bgColor = const Color(0xFF4338CA); // Sky Indigo
      text = 'SKY';
    } else if (l.contains('agua') || l.contains('sacmex')) {
      bgColor = const Color(0xFF0D9488); // Agua Teal
      icon = Icons.water_drop_rounded;
    } else {
      icon = Icons.receipt_long_rounded;
    }

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(size * 0.28),
        boxShadow: [
          BoxShadow(
            color: bgColor.withOpacity(0.3),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      alignment: Alignment.center,
      child: icon != null
          ? Icon(icon, color: Colors.white, size: size * 0.55)
          : Text(
              text,
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w900,
                fontSize: size * (text.length > 3 ? 0.26 : 0.38),
                letterSpacing: -0.5,
              ),
              textAlign: TextAlign.center,
            ),
    );
  }
}
