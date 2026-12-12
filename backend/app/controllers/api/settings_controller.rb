module Api
  class SettingsController < ApplicationController
    def show
      render json: { settings: serialize_settings(WorrySetting.current) }
    end

    def update
      settings = WorrySetting.current
      if settings.update(settings_params)
        render json: { settings: serialize_settings(settings) }
      else
        render json: { errors: settings.errors.full_messages }, status: :unprocessable_entity
      end
    end

    private

    def settings_params
      params.require(:settings).permit(:worry_time, :worry_duration_minutes)
    end

    def serialize_settings(settings)
      settings.as_json(only: [ :id, :worry_time, :worry_duration_minutes, :updated_at ])
    end
  end
end
