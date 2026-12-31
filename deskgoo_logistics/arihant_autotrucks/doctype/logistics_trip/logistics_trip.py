# Copyright (c) 2026, indra @Deskgoo and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class LogisticsTrip(Document):
	def validate(self):
		self.calculate_distance_and_fuel()

	def calculate_distance_and_fuel(self):
		starting_km = self.starting_km or 0
		ending_km = self.ending_km or 0
		total_km = ending_km - starting_km
		if total_km < 0:
			total_km = 0
		self.total_km = total_km

		starting_fuel = self.starting_fuel_litres or 0
		added_fuel = self.added_fuel_quantity or 0
		closing_fuel = self.closing_fuel_litres or 0
		fuel_consumed = starting_fuel + added_fuel - closing_fuel
		if fuel_consumed < 0:
			fuel_consumed = 0
		self.fuel_consumed_litres = fuel_consumed

		if fuel_consumed > 0:
			self.average_km_per_litre = round(total_km / fuel_consumed, 3)
		else:
			self.average_km_per_litre = 0
