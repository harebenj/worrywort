module Api
  class SettingsController < ApplicationController
    def show
      render json: { settings: serialize_settings(current_user.settings_record) }
    end

    def update
      settings = current_user.settings_record
      if settings.update(settings_params)
        render json: { settings: serialize_settings(settings) }
      else
        render json: { errors: settings.errors.full_messages }, status: :unprocessable_entity
      end
    end

    private

    def settings_params
      params.require(:settings).permit(:worry_time, :worry_duration_minutes, :timezone, :push_enabled)
    end

    def serialize_settings(settings)
      settings.as_json(only: [ :id, :worry_time, :worry_duration_minutes, :timezone, :push_enabled, :updated_at ])
    end
  end
end
