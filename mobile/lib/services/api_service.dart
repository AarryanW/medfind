import 'dart:convert';
import 'package:http/http.dart' as http;

class ApiService {
  // Use 10.0.2.2 to connect to local host machine from Android Emulator.
  // Change to '127.0.0.1:8000' or 'localhost:8000' for iOS simulators, 
  // or a public IP for physical devices.
  static const String baseUrl = 'http://10.0.2.2:8000';

  // Search medicines by name/generic name
  static Future<List<dynamic>> searchMedicines(String query) async {
    final url = Uri.parse('$baseUrl/medicine/search?q=${Uri.encodeComponent(query)}');
    try {
      final response = await http.get(url);
      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Server returned error: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to connect to backend: $e');
    }
  }

  // Find nearby pharmacies that have the medicine available
  static Future<List<dynamic>> searchNearbyPharmacies({
    required double latitude,
    required double longitude,
    required String medicine,
    double radiusKm = 5.0,
  }) async {
    final url = Uri.parse(
      '$baseUrl/pharmacy/nearby?lat=$latitude&lon=$longitude&medicine=${Uri.encodeComponent(medicine)}&radius=$radiusKm',
    );
    try {
      final response = await http.get(url);
      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Server returned error: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to connect to backend: $e');
    }
  }

  // Fetch detail of a single pharmacy
  static Future<Map<String, dynamic>> getPharmacyDetail(String id) async {
    final url = Uri.parse('$baseUrl/pharmacy/$id');
    try {
      final response = await http.get(url);
      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Server returned error: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Failed to connect to backend: $e');
    }
  }
}
