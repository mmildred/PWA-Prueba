import 'package:flutter_test/flutter_test.dart';
import 'package:gestopago_app/main.dart';

void main() {
  testWidgets('GestoPagoApp renders LoginScreen smoke test', (WidgetTester tester) async {
    // Build our app and trigger a frame.
    await tester.pumpWidget(const GestoPagoApp());
    await tester.pumpAndSettle();

    // Verify that login screen elements are present
    expect(find.textContaining('Gesto Pago'), findsWidgets);
    expect(find.text('Iniciar Sesión'), findsWidgets);
  });
}
